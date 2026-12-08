import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';

import { DATABASE_CONNECTION } from '../../../../../infra/mongoose/database.config';
import { MarshallRepository } from '../repository';
import { Marshall, MarshallDocument } from '../schemas';
import { SpecifyMassRepository } from '../../../essays/specifyMass/repository';

@Injectable()
export class MaximumMixtureDensity_Marshall_Service {
  private readonly logger = new Logger(MaximumMixtureDensity_Marshall_Service.name);

  constructor(
    @InjectModel(Marshall.name, DATABASE_CONNECTION.ASPHALT)
    private readonly marshallModel: Model<MarshallDocument>,
    private readonly marshallRepository: MarshallRepository,
    private readonly specificMassRepository: SpecifyMassRepository,
  ) {}

  private getErrorMessage(error: unknown): string {
    return error instanceof Error ? error.message : String(error);
  }

  async getIndexesOfMissesSpecificGravity(aggregates: any[]) {
    try {
      if (!Array.isArray(aggregates) || aggregates.length === 0) {
        throw new Error('Aggregates array is required and must not be empty');
      }

      this.logger.log(`Getting indexes for ${aggregates.length} aggregates`);

      const materials = aggregates.map((element) => element._id);

      const materialsData = await Promise.all(
        materials.map((materialId) =>
          this.specificMassRepository.findOne({
            'generalData.material._id': materialId,
          }),
        ),
      );

      const foundMaterials = materialsData.filter((material) => material !== null);

      this.logger.log(`Found ${foundMaterials.length} material records`);

      const missesSpecificGravity = materialsData.map((material, index) => {
        const materialId = materials[index];

        if (!material) {
          this.logger.warn(
            `Material ${materialId} not found in SpecifyMass database`,
          );

          return {
            value: 2.65,
            _id: materialId,
            name: aggregates[index]?.name || `Material ${index + 1}`,
            hasRealData: false,
            status: 'not_found',
          };
        }

        const results = material.results as any;
        let bulkSpecifyMass: number | null = null;

        if (results?.bulk_specify_mass !== undefined) {
          bulkSpecifyMass = results.bulk_specify_mass;
          this.logger.log(
            `Using bulk_specify_mass from results (direct): ${bulkSpecifyMass}`,
          );
        } else if (results?.data?.bulk_specify_mass !== undefined) {
          bulkSpecifyMass = results.data.bulk_specify_mass;
          this.logger.log(
            `Using bulk_specify_mass from results.data: ${bulkSpecifyMass}`,
          );
        }

        if (
          bulkSpecifyMass === null ||
          bulkSpecifyMass === undefined ||
          bulkSpecifyMass <= 0 ||
          bulkSpecifyMass > 5
        ) {
          this.logger.warn(
            `Invalid or missing bulk_specify_mass for material: ${material._id}`,
          );
          bulkSpecifyMass = 2.65;
        }

        const materialType = material.generalData?.material?.type as
          | 'coarseAggregate'
          | 'fineAggregate'
          | 'filler'
          | 'asphaltBinder'
          | 'CAP'
          | 'other';

        const hasRealData =
          bulkSpecifyMass !== 2.65 &&
          bulkSpecifyMass > 0 &&
          bulkSpecifyMass <= 5;

        return {
          value: bulkSpecifyMass,
          _id: material._id.toString(),
          name: material.generalData.material.name,
          materialType,
          hasRealData,
          status: hasRealData ? 'real_data' : 'fallback',
        };
      });

      this.logger.log(`Returning ${missesSpecificGravity.length} indexes`);

      return {
        missesSpecificGravity,
        summary: {
          totalAggregates: aggregates.length,
          foundInDb: foundMaterials.length,
          hasRealData: missesSpecificGravity.filter(
            (index) => index.hasRealData,
          ).length,
          usingFallback: missesSpecificGravity.filter(
            (index) => !index.hasRealData,
          ).length,
        },
      };
    } catch (error: unknown) {
      const message = this.getErrorMessage(error);

      this.logger.error(
        `Error in getIndexesOfMissesSpecificGravity: ${message}`,
      );

      if (error instanceof Error) {
        this.logger.error(`Full error: ${error.stack}`);
      }

      throw new Error(
        `Failed to calculate max specific gravity: ${message}`,
      );
    }
  }

  async calculateDmtData(body: any): Promise<any> {
    try {
      const {
        aggregates,
        percentsOfDosage,
        trial,
        missingSpecificGravity,
      } = body;

      this.logger.log('Calculating DMT data', {
        aggregatesCount: aggregates?.length,
        trial,
        percentsOfDosageLength: percentsOfDosage?.length,
        missingSpecificGravityCount: missingSpecificGravity?.length,
      });

      if (!trial) {
        throw new Error('Trial é obrigatório');
      }

      if (!percentsOfDosage || percentsOfDosage.length === 0) {
        throw new Error('PercentsOfDosage é obrigatório');
      }

      if (!aggregates || aggregates.length === 0) {
        throw new Error('Aggregates é obrigatório');
      }

      const materials = aggregates.map((element) => element._id);

      const listOfMaterials = await Promise.all(
        materials.map((materialId) =>
          this.specificMassRepository.findOne({
            'generalData.material._id': materialId,
          }),
        ),
      );

      const listOfSpecificGravities: (number | null)[] = [];

      let denominadorLessOne = 0;
      let denominadorLessHalf = 0;
      let denominador = 0;
      let denominadorPlusHalf = 0;
      let denominadorPlusOne = 0;

      for (let i = 0; i < listOfMaterials.length; i++) {
        const material = listOfMaterials[i];

        const missingGravity = missingSpecificGravity?.find(
          (item) => item._id === aggregates[i]._id,
        );

        if (missingGravity && missingGravity.hasRealData === false) {
          listOfSpecificGravities[i] = Number(missingGravity.value);

          this.logger.log(
            `Using frontend value for ${aggregates[i].name}: ${missingGravity.value}`,
          );
        } else if (material) {
          const materialType = material.generalData?.material?.type;

          if (
            materialType === 'coarseAggregate' ||
            materialType === 'fineAggregate'
          ) {
            const experiment: any = await this.specificMassRepository.findOne({
              'generalData.material._id': material.generalData.material._id,
            });

            if (
              !experiment ||
              !experiment.results ||
              !experiment.results.bulk_specify_mass
            ) {
              throw new Error(
                `Material ${aggregates[i].name} não possui massa específica válida`,
              );
            }

            listOfSpecificGravities[i] =
              experiment.results.bulk_specify_mass;

            this.logger.log(
              `Using database value for ${aggregates[i].name}: ${listOfSpecificGravities[i]}`,
            );
          }
        } else {
          throw new Error(
            `Material ${aggregates[i].name} não encontrado e sem valor fornecido`,
          );
        }

        const specificGravity = listOfSpecificGravities[i];

        if (
          percentsOfDosage[i] &&
          percentsOfDosage[i].length >= 5 &&
          specificGravity
        ) {
          denominadorLessOne += percentsOfDosage[i][4] / specificGravity;
          denominadorLessHalf += percentsOfDosage[i][3] / specificGravity;
          denominador += percentsOfDosage[i][2] / specificGravity;
          denominadorPlusHalf += percentsOfDosage[i][1] / specificGravity;
          denominadorPlusOne += percentsOfDosage[i][0] / specificGravity;
        }
      }

      this.logger.log('DMT denominators calculated', {
        denominadorLessOne,
        denominadorLessHalf,
        denominador,
        denominadorPlusHalf,
        denominadorPlusOne,
      });

      const maxSpecificGravity = {
        result: {
          lessOne: 100 / (denominadorLessOne + (trial - 1) / 1.03),
          lessHalf: 100 / (denominadorLessHalf + (trial - 0.5) / 1.03),
          normal: 100 / (denominador + trial / 1.03),
          plusHalf: 100 / (denominadorPlusHalf + (trial + 0.5) / 1.03),
          plusOne: 100 / (denominadorPlusOne + (trial + 1) / 1.03),
        },
        method: 'DMT',
      };

      this.logger.log('DMT calculated successfully', maxSpecificGravity);

      return { maxSpecificGravity, listOfSpecificGravities };
    } catch (error: unknown) {
      const message = this.getErrorMessage(error);

      this.logger.error(`Error in calculateDmtData: ${message}`);

      throw new Error(
        `Failed to calculate max specific gravity: ${message}`,
      );
    }
  }

  async calculateGmmData(body: any) {
    try {
      const {
        gmm: valuesOfGmm,
        temperatureOfWaterGmm,
        aggregates,
      } = body;

      if (!Array.isArray(valuesOfGmm)) {
        throw new Error('GMM values are required and must be an array');
      }

      if (!Array.isArray(aggregates)) {
        throw new Error('Aggregates are required and must be an array');
      }

      const materials = aggregates.map((element) => element._id);

      const listOfMaterials = await Promise.all(
        materials.map((materialId) =>
          this.specificMassRepository.findOne({
            'generalData.material._id': materialId,
          }),
        ),
      );

      const listOfSpecificGravities = listOfMaterials.map((material) => {
        if (!material?.generalData?.material) {
          return null;
        }

        const materialType = material.generalData.material.type;

        const isAggregate = [
          'coarseAggregate',
          'fineAggregate',
          'filler',
        ].includes(materialType);

        const results = material.results as any;
        const bulkSpecifyMass = results?.data?.bulk_specify_mass;

        if (
          isAggregate &&
          bulkSpecifyMass !== undefined &&
          bulkSpecifyMass !== null
        ) {
          return bulkSpecifyMass;
        }

        return null;
      });

      const gmm = Array.from({ length: 5 }, (_, index) => {
        return valuesOfGmm.find((item) => item.id - 1 === index) || null;
      });

      const content = gmm.map((gmmItem, index) => {
        if (!gmmItem) {
          this.logger.warn(`GMM item ${index + 1} is missing`);
          return null;
        }

        if (gmmItem.value !== undefined && gmmItem.value !== null) {
          return gmmItem.value;
        }

        const hasRequiredFields =
          gmmItem.massOfDrySample !== undefined &&
          gmmItem.massOfContainer_Water_Sample !== undefined &&
          gmmItem.massOfContainer_Water !== undefined &&
          temperatureOfWaterGmm !== undefined;

        if (!hasRequiredFields) {
          this.logger.warn(
            `Missing required fields for GMM calculation at index ${index}`,
          );
          return null;
        }

        const massDry = parseFloat(gmmItem.massOfDrySample);
        const massContainerWaterSample = parseFloat(
          gmmItem.massOfContainer_Water_Sample,
        );
        const massContainerWater = parseFloat(
          gmmItem.massOfContainer_Water,
        );
        const tempWater = parseFloat(temperatureOfWaterGmm);

        if (
          isNaN(massDry) ||
          isNaN(massContainerWaterSample) ||
          isNaN(massContainerWater) ||
          isNaN(tempWater)
        ) {
          this.logger.warn(
            `Invalid numeric values for GMM calculation at index ${index}`,
          );
          return null;
        }

        const denominator =
          massContainerWaterSample - massContainerWater;
        const difference = massDry - denominator;

        if (Math.abs(difference) < 0.0001) {
          this.logger.warn(
            `Division by near-zero value in GMM calculation at index ${index}`,
          );
          return null;
        }

        const result = (massDry / difference) * tempWater;

        if (!isFinite(result) || result <= 0) {
          this.logger.warn(
            `Invalid GMM result at index ${index}: ${result}`,
          );
          return null;
        }

        return result;
      });

      const maxSpecificGravity = {
        result: {
          lessOne: content[0],
          lessHalf: content[1],
          normal: content[2],
          plusHalf: content[3],
          plusOne: content[4],
        },
        method: 'GMM',
      };

      return { maxSpecificGravity, listOfSpecificGravities };
    } catch (error: unknown) {
      const message = this.getErrorMessage(error);

      this.logger.error(`Error in calculateGmmData: ${message}`);

      if (error instanceof Error) {
        this.logger.error(`Stack trace: ${error.stack}`);
      }

      throw new Error(
        `Failed to calculate max specific gravity GMM: ${message}`,
      );
    }
  }

  async calculateRiceTest(body: any): Promise<any> {
    this.logger.log('calculate rice test', { body });

    try {
      return body.map((item) => ({
        id: item.id,
        Teor: item.teor,
        GMM:
          item.massOfDrySample /
          (item.massOfDrySample -
            (item.massOfContainerWaterSample -
              item.massOfContainerWater)),
      }));
    } catch (error: unknown) {
      this.logger.error(
        `Error in calculateRiceTest: ${this.getErrorMessage(error)}`,
      );

      throw new Error('Failed to calculate rice test.');
    }
  }

  async saveMistureMaximumDensityData(body: any, userId: string) {
    this.logger.log(
      'save marshall maximum mixture density data on maximum-mixture-density.marshall.service.ts',
      { body },
    );

    const { name, ...maximumMixtureDensityWithoutName } =
      body.maximumMixtureDensityData;

    const marshallExists = await this.marshallRepository.findOne(
      name,
      userId,
    );

    const marshallWithMaximumMixtureDensity = {
      ...marshallExists.toObject(),
      maximumMixtureDensityData: maximumMixtureDensityWithoutName,
    };

    await this.marshallModel.updateOne(
      { _id: marshallExists._id },
      marshallWithMaximumMixtureDensity,
    );

    if (marshallExists.generalData.step < 5) {
      await this.marshallRepository.saveStep(
        { _id: marshallExists._id },
        5,
      );
    }

    return true;
  }
}
