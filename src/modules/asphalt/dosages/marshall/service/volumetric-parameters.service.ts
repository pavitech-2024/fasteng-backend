import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { DATABASE_CONNECTION } from '../../../../../infra/mongoose/database.config';
import { MarshallRepository } from '../repository';
import { Marshall, MarshallDocument } from '../schemas';

interface SampleData {
  asphaltContent: number;
  sumOfSaturatedMass: number;
  sumOfDryMass: number;
  sumOfSubmergedMass: number;
  stability: number;
  fluency: number;
  diametricalCompressionStrength: number;
  temperatureOfWater: number;
  maxSpecificGravity: number;
}

interface SampleMassData {
  dryMass: number;
  drySurfaceSaturatedMass: number;
  submergedMass: number;
  stability: number;
  fluency: number;
  diametricalCompressionStrength: number;
}

export interface VolumetricParametersResult {
  pointsOfCurveDosageVv: { x: number; y: number }[];
  pointsOfCurveDosageRBV: { x: number; y: number }[];
  volumetricParameters: any[];
}

@Injectable()
export class VolumetricParameters_Marshall_Service {
  private readonly logger = new Logger(
    VolumetricParameters_Marshall_Service.name,
  );

  private readonly waterTemperatures: Record<string, number> = {
    '15°C - 0.9991': 0.9991,
    '16°C - 0.9989': 0.9989,
    '17°C - 0.9988': 0.9988,
    '18°C - 0.9986': 0.9986,
    '19°C - 0.9984': 0.9984,
    '20°C - 0.9982': 0.9982,
    '21°C - 0.9980': 0.998,
    '22°C - 0.9978': 0.9978,
    '23°C - 0.9975': 0.9975,
    '24°C - 0.9973': 0.9973,
    '25°C - 0.9970': 0.997,
    '26°C - 0.9968': 0.9968,
    '27°C - 0.9965': 0.9965,
    '28°C - 0.9962': 0.9962,
    '29°C - 0.9959': 0.9959,
    '30°C - 0.9956': 0.9956,
  };

  constructor(
    @InjectModel(Marshall.name, DATABASE_CONNECTION.ASPHALT)
    private readonly marshallModel: Model<MarshallDocument>,
    private readonly marshallRepository: MarshallRepository,
  ) {}

  async setVolumetricParameters(body: any) {
    try {
      this.logger.log(
        'Received data in setVolumetricParameters',
        { body },
      );

      const { maxSpecificGravity } = body;
      const method = maxSpecificGravity?.method;

      this.logger.log(`Detected specific gravity method: ${method}`);

      if (method !== 'DMT' && method !== 'GMM') {
        throw new Error(
          `Invalid or missing specific gravity method: ${method}`,
        );
      }

      const maxSpecificGravityData =
        maxSpecificGravity?.results ?? maxSpecificGravity?.result;

      if (!maxSpecificGravityData) {
        throw new Error(
          `${method}: maxSpecificGravity results not found`,
        );
      }

      return this.processVolumetricParameters(
        body.volumetricParametersData,
        body.trial,
        body.temperatureOfWater,
        maxSpecificGravityData,
      );
    } catch (error) {
      this.logger.error(
        'Failed to set volumetric parameters',
        error,
      );

      throw new Error(
        `Failed to set volumetric parameters: ${this.getErrorMessage(error)}`,
      );
    }
  }

  private getErrorMessage(error: unknown): string {
    return error instanceof Error
      ? error.message
      : String(error);
  }

  private getAsphaltContentData(
    asphaltContent: string,
    binderTrial: number,
    maxSpecificGravityData: any,
  ) {
    const asphaltContents: Record<
      string,
      { increment: number; gravityKey: string }
    > = {
      lessOne: {
        increment: -1,
        gravityKey: 'lessOne',
      },
      lessHalf: {
        increment: -0.5,
        gravityKey: 'lessHalf',
      },
      normal: {
        increment: 0,
        gravityKey: 'normal',
      },
      plusHalf: {
        increment: 0.5,
        gravityKey: 'plusHalf',
      },
      plusOne: {
        increment: 1,
        gravityKey: 'plusOne',
      },
    };

    const contentData = asphaltContents[asphaltContent];

    if (!contentData) {
      throw new Error(`Invalid asphalt content: ${asphaltContent}`);
    }

    return {
      asphaltContentResult: binderTrial + contentData.increment,
      maxSpecificGravity: maxSpecificGravityData[contentData.gravityKey],
    };
  }

  private isValidSampleData(
  value: unknown,
): value is SampleMassData[] {
  if (!Array.isArray(value)) {
    return false;
  }

  return value.every((sample: unknown) => {
    if (typeof sample !== 'object' || sample === null) {
      return false;
    }

    const data = sample as Record<string, unknown>;

    return (
      typeof data.dryMass === 'number' &&
      typeof data.drySurfaceSaturatedMass === 'number' &&
      typeof data.submergedMass === 'number' &&
      typeof data.stability === 'number' &&
      typeof data.fluency === 'number' &&
      typeof data.diametricalCompressionStrength === 'number' &&
      Object.values(data).every(
        (field) => field !== null && field !== undefined,
      )
    );
  });
}

  private calculateAverage(
    values: number[],
    ignoreZero = false,
  ): number {
    const filteredValues = values.filter(
      (value) =>
        value !== null &&
        value !== undefined &&
        (!ignoreZero || value !== 0),
    );

    if (!filteredValues.length) {
      return 0;
    }

    const sum = filteredValues.reduce(
      (acc, value) => acc + value,
      0,
    );

    return sum / filteredValues.length;
  }

  private calculateSampleMassData(
    samples: SampleMassData[],
  ) {
    return {
      sumOfDryMass: samples.reduce(
        (acc, sample) => acc + sample.dryMass,
        0,
      ),

      sumOfSaturatedMass: samples.reduce(
        (acc, sample) => acc + sample.drySurfaceSaturatedMass,
        0,
      ),

      sumOfSubmergedMass: samples.reduce(
        (acc, sample) => acc + sample.submergedMass,
        0,
      ),

      stability: this.calculateAverage(
        samples.map((sample) => sample.stability),
        true,
      ),

      fluency: this.calculateAverage(
        samples.map((sample) => sample.fluency),
        true,
      ),

      diametricalCompressionStrength: this.calculateAverage(
        samples.map(
          (sample) => sample.diametricalCompressionStrength,
        ),
        true,
      ),
    };
  }

  private async processVolumetricParameters(
    volumetricParametersData: Record<string, unknown>,
    binderTrial: number,
    temperatureOfWater: number,
    maxSpecificGravityData: any,
  ): Promise<VolumetricParametersResult> {
    const pointsOfCurveDosageVv: { x: number; y: number }[] = [];
    const pointsOfCurveDosageRBV: { x: number; y: number }[] = [];
    const volumetricParameters = [];

    const validContents: [string, SampleMassData[]][] = [];

for (const [key, samples] of Object.entries(
  volumetricParametersData,
)) {
  if (this.isValidSampleData(samples)) {
    validContents.push([key, samples]);
  }
}

    this.logger.log(
      `Processed asphalt contents: ${validContents.length}`,
      {
        contents: validContents.map(([key]) => key),
      },
    );

    for (const [asphaltContent, samples] of validContents) {
      const {
        asphaltContentResult,
        maxSpecificGravity,
      } = this.getAsphaltContentData(
        asphaltContent,
        binderTrial,
        maxSpecificGravityData,
      );

      this.logger.log(
        `Processing asphalt content: ${asphaltContent}`,
        {
          binderContent: asphaltContentResult,
          maxSpecificGravity,
        },
      );

      const massData = this.calculateSampleMassData(samples);

      const sampleData: SampleData = {
        ...massData,
        asphaltContent: asphaltContentResult,
        temperatureOfWater,
        maxSpecificGravity,
      };

      const result = await this.calculateVolumetricParameters(
        sampleData,
      );

      pointsOfCurveDosageVv.push(
        ...result.pointsOfCurveDosageVv,
      );

      pointsOfCurveDosageRBV.push(
        ...result.pointsOfCurveDosageRBV,
      );

      volumetricParameters.push(
        ...result.volumetricParameters,
      );
    }

    this.logger.log(
      'Volumetric parameters calculated successfully',
      {
        pointsVv: pointsOfCurveDosageVv.length,
        pointsRBV: pointsOfCurveDosageRBV.length,
        parameters: volumetricParameters.length,
      },
    );

    return {
      volumetricParameters,
      pointsOfCurveDosageRBV,
      pointsOfCurveDosageVv,
    };
  }

  async calculateVolumetricParameters(
    samplesData: SampleData,
  ): Promise<VolumetricParametersResult> {
    try {
      const {
        asphaltContent,
        sumOfSaturatedMass,
        sumOfDryMass,
        sumOfSubmergedMass,
        stability,
        fluency,
        diametricalCompressionStrength,
        temperatureOfWater,
        maxSpecificGravity,
      } = samplesData;

      const samplesVolumes =
        sumOfSaturatedMass - sumOfSubmergedMass;

      const apparentBulkSpecificGravity =
        (sumOfDryMass / samplesVolumes) * temperatureOfWater;

      const volumeVoids =
        (maxSpecificGravity - apparentBulkSpecificGravity) /
        maxSpecificGravity;

      const voidsFilledAsphalt =
        (apparentBulkSpecificGravity * asphaltContent) / 102.7;

      const aggregateVolumeVoids =
        volumeVoids + voidsFilledAsphalt;

      const ratioBitumenVoid =
        voidsFilledAsphalt / aggregateVolumeVoids;

      const values = {
        volumeVoids,
        apparentBulkSpecificGravity,
        voidsFilledAsphalt,
        aggregateVolumeVoids,
        ratioBitumenVoid,
        fluency,
        stability,
        diametricalCompressionStrength,
        maxSpecificGravity,
      };

      return {
        volumetricParameters: [
          {
            asphaltContent,
            values,
          },
        ],

        pointsOfCurveDosageVv: [
          {
            x: asphaltContent,
            y: volumeVoids,
          },
        ],

        pointsOfCurveDosageRBV: [
          {
            x: asphaltContent,
            y: ratioBitumenVoid,
          },
        ],
      };
    } catch (error) {
      this.logger.error(
        'Failed to calculate volumetric parameters',
        error,
      );

      throw new Error(
        `Failed to calculate volumetric parameters: ${this.getErrorMessage(error)}`,
      );
    }
  }

  async confirmVolumetricParameters(body: any) {
    try {
      const {
        valuesOfVolumetricParameters,
        confirmedSpecificGravity,
        optimumContent,
        confirmedPercentsOfDosage,
        listOfSpecificGravities,
        temperatureOfWater,
      } = body;

      const dryMass = this.calculateAverage(
        valuesOfVolumetricParameters.map(
          (sample) => sample.dryMass,
        ),
      );

      const saturatedMass = this.calculateAverage(
        valuesOfVolumetricParameters.map(
          (sample) => sample.drySurfaceSaturatedMass,
        ),
      );

      const submergedMass = this.calculateAverage(
        valuesOfVolumetricParameters.map(
          (sample) => sample.submergedMass,
        ),
      );

      const stability = this.calculateAverage(
        valuesOfVolumetricParameters.map(
          (sample) => sample.stability,
        ),
        true,
      );

      const fluency = this.calculateAverage(
        valuesOfVolumetricParameters.map(
          (sample) => sample.fluency,
        ),
        true,
      );

      const indirectTensileStrength = this.calculateAverage(
        valuesOfVolumetricParameters
          .filter(
            (sample) => sample.indirectTensileStrength !== 0,
          )
          .map(
            (sample) => sample.diametricalCompressionStrength,
          ),
        true,
      );

      const samplesVolumes = saturatedMass - submergedMass;

      const apparentBulkSpecificGravity =
        (dryMass / samplesVolumes) * temperatureOfWater;

      const volumeVoids =
        (confirmedSpecificGravity - apparentBulkSpecificGravity) /
        confirmedSpecificGravity;

      const voidsFilledAsphalt =
        (apparentBulkSpecificGravity * optimumContent) / 102.7;

      const aggregateVolumeVoids =
        volumeVoids + voidsFilledAsphalt;

      const ratioBitumenVoid =
        voidsFilledAsphalt / aggregateVolumeVoids;

      const quantitative = confirmedPercentsOfDosage.map(
        (percent, index) =>
          (confirmedSpecificGravity * percent * 10) /
          1000 /
          listOfSpecificGravities[index],
      );

      quantitative.unshift(
        optimumContent * 10 * confirmedSpecificGravity,
      );

      return {
        valuesOfVolumetricParameters,
        asphaltContent: optimumContent,
        quantitative,
        values: {
          volumeVoids,
          apparentBulkSpecificGravity,
          voidsFilledAsphalt,
          aggregateVolumeVoids,
          ratioBitumenVoid,
          stability,
          fluency,
          indirectTensileStrength,
        },
      };
    } catch (error) {
      this.logger.error(
        'Failed to confirm volumetric parameters',
        error,
      );

      throw new Error(
        `Failed to confirm volumetric parameters: ${this.getErrorMessage(error)}`,
      );
    }
  }

  temperaturesOfWater(name: string): number | undefined {
    return this.waterTemperatures[name];
  }

  async saveVolumetricParametersData(
    body: any,
    userId: string,
  ): Promise<boolean> {
    try {
      this.logger.log(
        'Saving Marshall volumetric parameters step',
        { body },
      );

      const { name, ...volumetricParametersWithoutName } =
        body.volumetricParametersData;

      const marshallExists: any =
        await this.marshallRepository.findOne(name, userId);

      const marshallWithVolumetricParameters = {
        ...marshallExists._doc,
        volumetricParametersData: volumetricParametersWithoutName,
      };

      await this.marshallModel.updateOne(
        { _id: marshallExists._doc._id },
        marshallWithVolumetricParameters,
      );

      if (marshallExists._doc.generalData.step < 6) {
        await this.marshallRepository.saveStep(
          marshallExists,
          6,
        );
      }

      return true;
    } catch (error) {
      this.logger.error(
        'Failed to save Marshall volumetric parameters data',
        error,
      );

      throw error;
    }
  }
}
