import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { DATABASE_CONNECTION } from '../../../../../infra/mongoose/database.config';
import { MarshallRepository } from '../repository';
import { Marshall, MarshallDocument } from '../schemas';

interface CurvePoint {
  x: number;
  y: number;
}

export interface LinearEquation {
  a: number;
  b: number;
}

@Injectable()
export class OptimumBinderContent_Marshall_Service {
  private readonly logger = new Logger(
    OptimumBinderContent_Marshall_Service.name,
  );

  constructor(
    @InjectModel(Marshall.name, DATABASE_CONNECTION.ASPHALT)
    private readonly marshallModel: Model<MarshallDocument>,
    private readonly marshallRepository: MarshallRepository,
  ) {}

  async setOptimumBinderContentData(body: any) {
    try {
      const { volumetricParameters } = body.volumetricParametersData;

      const graphics = {
        rbv: [['Teor', 'Rbv']],
        vv: [['Teor', 'Vv']],
        sg: [['Teor', 'SpecificGravity']],
        gmb: [['Teor', 'Gmb']],
        stability: [['Teor', 'Stability']],
        vam: [['Teor', 'Vam']],
      };

      volumetricParameters.forEach(({ asphaltContent, values }) => {
        graphics.rbv.push([
          asphaltContent,
          values.ratioBitumenVoid * 100,
        ]);

        graphics.vv.push([
          asphaltContent,
          values.volumeVoids * 100,
        ]);

        graphics.sg.push([
          asphaltContent,
          values.maxSpecificGravity,
        ]);

        graphics.gmb.push([
          asphaltContent,
          values.apparentBulkSpecificGravity,
        ]);

        graphics.stability.push([
          asphaltContent,
          values.stability,
        ]);

        graphics.vam.push([
          asphaltContent,
          values.aggregateVolumeVoids * 100,
        ]);
      });

      return graphics;
    } catch (error) {
      this.logger.error(
        'Failed to set optimum binder content graphs.',
        error,
      );

      throw new Error(
        'Failed to set optimum binder content graphs.',
      );
    }
  }

  async plotDosageGraph(
    dnitBands: string,
    volumetricParameters: any,
    binderTrial: number,
    percentsOfDosage: number[],
  ) {
    try {
      this.logger.log(
        'Setting dosage graph on optimum-binder.marshall.service.ts',
        {
          dnitBands,
          volumetricParameters,
          binderTrial,
        },
      );

      const {
        pointsOfCurveDosageRBV,
        pointsOfCurveDosageVv,
      } = volumetricParameters;

      const curveRBV = this.calculateEquationRBV(
        pointsOfCurveDosageRBV,
      );

      const curveVv = this.calculateEquationVv(
        pointsOfCurveDosageVv,
      );

      const pointsOfCurveDosage = [-1, -0.5, 0, 0.5, 1].map(
        (increment) => {
          const asphaltContent = binderTrial + increment;

          return [
            asphaltContent,
            this.calculateVv(asphaltContent, curveVv) * 100,
            this.calculateRBV(asphaltContent, curveRBV) * 100,
          ];
        },
      );

      const optimumContent = this.calculateVv4(
        binderTrial - 1,
        this.calculateVv(binderTrial - 1, curveVv),
        binderTrial - 0.5,
        this.calculateVv(binderTrial - 0.5, curveVv),
      );

      const confirmedPercentsOfDosage =
        await this.confirmPercentsOfDosage(
          percentsOfDosage,
          optimumContent,
        );

      return {
        pointsOfCurveDosage,
        optimumContent,
        confirmedPercentsOfDosage,
        curveRBV,
        curveVv,
      };
    } catch (error) {
      this.logger.error(
        'Failed to set optimum binder dosage graph.',
        error,
      );

      throw new Error(
        'Failed to set optimum binder dosage graph.',
      );
    }
  }

  private extractPercentsOfDosage(
    percentageInputs: any[],
  ): number[] {
    const percentagesById = new Map<string, number>();

    Object.entries(percentageInputs[0]).forEach(([key, value]) => {
      const id = key.split('_')[1];

      percentagesById.set(id, value as number);
    });

    return Array.from(percentagesById.values());
  }

  async confirmPercentsOfDosage(
    percentageInputs: any[],
    optimumContent: number,
  ): Promise<number[]> {
    const percentsOfDosage = this.extractPercentsOfDosage(
      percentageInputs,
    );

    return percentsOfDosage.map(
      (percent) => (100 - optimumContent) * (percent / 100),
    );
  }

  async getExpectedParameters(body: any) {
    try {
      const {
        optimumContent,
        maxSpecificGravity,
        listOfSpecificGravities,
        trial: trialAsphaltContent,
        confirmedPercentsOfDosage,
        curveVv,
        curveRBV,
      } = body;

      let newMaxSpecificGravity: number;

      if (maxSpecificGravity.method === 'GMM') {
        const GMMs = [
          maxSpecificGravity.results.lessOne,
          maxSpecificGravity.results.lessHalf,
          maxSpecificGravity.results.normal,
          maxSpecificGravity.results.plusHalf,
          maxSpecificGravity.results.plusOne,
        ];

        const contents = [
          trialAsphaltContent - 1,
          trialAsphaltContent - 0.5,
          trialAsphaltContent,
          trialAsphaltContent + 0.5,
          trialAsphaltContent + 1,
        ];

        const data: CurvePoint[] = GMMs.reduce(
          (points: CurvePoint[], gmm: number, index: number) => {
            if (gmm) {
              points.push({
                x: contents[index],
                y: gmm,
              });
            }

            return points;
          },
          [],
        );

        const coefficients = this.calculateEquation(data);

        newMaxSpecificGravity =
          coefficients.a * optimumContent + coefficients.b;
      } else {
        const denominator = confirmedPercentsOfDosage.reduce(
          (acc: number, percent: number, index: number) =>
            acc + percent / listOfSpecificGravities[index],
          0,
        );

        newMaxSpecificGravity =
          100 / (denominator + optimumContent / 1.03);
      }

      const Vv = this.calculateVv(optimumContent, curveVv);

      const Gmb = newMaxSpecificGravity * (1 - Vv);

      const Vcb = (Gmb * optimumContent) / 1.027;

      const RBV = this.calculateRBV(optimumContent, curveRBV);

      const Vam = (Vv * 100 + Vcb) / 100;

      return {
        Vv,
        RBV,
        Vam,
        Gmb,
        newMaxSpecificGravity,
      };
    } catch (error) {
      this.logger.error(
        'Failed to set optimum binder expected parameters.',
        error,
      );

      throw new Error(
        'Failed to set optimum binder expected parameters.',
      );
    }
  }

  calculateContentVv(
    y: number,
    curveVv: LinearEquation,
  ): number {
    return (y - curveVv.b) / curveVv.a;
  }

  calculateContentRBV(
    y: number,
    curveRBV: LinearEquation,
  ): number {
    return (y - curveRBV.b) / curveRBV.a;
  }

  calculateVv(
    x: number,
    curveVv: LinearEquation,
  ): number {
    return curveVv.a * x + curveVv.b;
  }

  calculateRBV(
    x: number,
    curveRBV: LinearEquation,
  ): number {
    return curveRBV.a * x + curveRBV.b;
  }

  calculateEquationVv(data: CurvePoint[]): LinearEquation {
    return this.calculateEquation(data);
  }

  calculateEquationRBV(data: CurvePoint[]): LinearEquation {
    return this.calculateEquation(data);
  }

  calculateEquation(data: CurvePoint[]): LinearEquation {
    const length = data.length;

    const sumX = this.sumX(data);
    const sumY = this.sumY(data);

    const denominator =
      length * this.sumPow2X(data) - Math.pow(sumX, 2);

    const a =
      (length * this.sumXY(data) - sumX * sumY) /
      denominator;

    const b = this.yBar(data) - a * this.xBar(data);

    return { a, b };
  }

  calculateVv4(
    x1: number,
    y1: number,
    x2: number,
    y2: number,
  ): number {
    const slope = (y2 - y1) / (x2 - x1);

    return ((0.04 - y1) / slope) + x1;
  }

  private sumXY(data: CurvePoint[]): number {
    return data.reduce(
      (acc, { x, y }) => acc + x * y,
      0,
    );
  }

  private sumX(data: CurvePoint[]): number {
    return data.reduce(
      (acc, { x }) => acc + x,
      0,
    );
  }

  private sumY(data: CurvePoint[]): number {
    return data.reduce(
      (acc, { y }) => acc + y,
      0,
    );
  }

  private sumPow2X(data: CurvePoint[]): number {
    return data.reduce(
      (acc, { x }) => acc + Math.pow(x, 2),
      0,
    );
  }

  private yBar(data: CurvePoint[]): number {
    return this.sumY(data) / data.length;
  }

  private xBar(data: CurvePoint[]): number {
    return this.sumX(data) / data.length;
  }

  async saveStep7Data(
    body: any,
    userId: string,
  ): Promise<boolean> {
    try {
      this.logger.log(
        'Saving Marshall optimum binder content step on optimum-binder.marshall.service.ts',
        { body },
      );

      const { name } = body.optimumBinderContentData;

      const marshallExists: any =
        await this.marshallRepository.findOne(name, userId);

      const optimumBinderContentWithoutName = Object.fromEntries(
        Object.entries(body.optimumBinderContentData).filter(
          ([key]) => key !== 'name',
        ),
      );

      const marshallWithOptimumBinderContent = {
        ...marshallExists._doc,
        optimumBinderContentData: optimumBinderContentWithoutName,
      };

      await this.marshallModel.updateOne(
        { _id: marshallExists._doc._id },
        marshallWithOptimumBinderContent,
      );

      if (marshallExists._doc.generalData.step < 7) {
        await this.marshallRepository.saveStep(
          marshallExists,
          7,
        );
      }

      return true;
    } catch (error) {
      this.logger.error(
        'Failed to save Marshall step 7 data.',
        error,
      );

      throw error;
    }
  }
}
