import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { DATABASE_CONNECTION } from '../../../../../infra/mongoose/database.config';
import { ViscosityRotationalRepository } from '../../../essays/viscosityRotational/repository';
import { MarshallRepository } from '../repository';
import { Marshall, MarshallDocument } from '../schemas';

@Injectable()
export class SetBinderTrial_Marshall_Service {
  private readonly logger = new Logger(SetBinderTrial_Marshall_Service.name);

  constructor(
    @InjectModel(Marshall.name, DATABASE_CONNECTION.ASPHALT)
    private readonly marshallModel: Model<MarshallDocument>,
    private readonly viscosityRepository: ViscosityRotationalRepository,
    private readonly marshallRepository: MarshallRepository,
  ) {}

  async calculateInitlaBinderTrial(body: any) {
    this.logger.log(
      'calculate marshall set initial binder trial > [body]',
      { body },
    );

    const { trial, percentsOfDosages, binder } = body;

    const newPercent = 100 - trial;

    const modifiedPercentsOfDosages = Object.entries(percentsOfDosages[0]).map(
  ([key, value]) => ({
    _id: key.split('_')[1],
    value: Number(value),
  }),
);
    const trials = [
      { trial: 'oneLess', variation: 1 },
      { trial: 'halfLess', variation: 0.5 },
      { trial: 'normal', variation: 0 },
      { trial: 'halfPlus', variation: -0.5 },
      { trial: 'onePlus', variation: -1 },
    ];

    const percentsOfDosage = modifiedPercentsOfDosages.map((dosage) => {
      const values = trials.map(({ trial: trialName, variation }) => ({
        material: dosage._id,
        value: ((newPercent - variation) * dosage.value) / 100,
        trial: trialName,
      }));

      return values;
    });

    const newPercentOfDosage = modifiedPercentsOfDosages.map((dosage) => {
      return trials
        .slice()
        .reverse()
        .map(({ variation }) => ((newPercent - variation) * dosage.value) / 100);
    });

   const percentOfDosageToReturn: {
  material?: string;
  value: number;
  trial: string;
}[][] = [...percentsOfDosage];

    percentOfDosageToReturn.push([
      { trial: 'oneLess', value: trial - 1 },
      { trial: 'halfLess', value: trial - 0.5 },
      { trial: 'normal', value: trial },
      { trial: 'halfPlus', value: trial + 0.5 },
      { trial: 'onePlus', value: trial + 1 },
    ]);

    const bandsOfTemperatures = await this.getBandsOfTemperatures(binder);

    return {
      result: {
        bandsOfTemperatures,
        percentsOfDosage: percentOfDosageToReturn,
        newPercentOfDosage,
      },
    };
  }

  async getBandsOfTemperatures(binder: any): Promise<any> {
  const binderId = typeof binder === 'string' ? binder : binder._id;

  const resultRotational = await this.viscosityRepository.findOne({
    'generalData.material._id': binderId,
  });

  if (!resultRotational) {
    throw new NotFoundException(
      'O ligante selecionado não passou por nenhum ensaio de viscosidade ainda.',
    );
  }

  const {
    machiningTemperatureRange,
    compressionTemperatureRange,
  } = resultRotational.results.data;


    const calculateAverage = (higher: number, lower: number) => ({
      higher,
      average: (higher + lower) / 2,
      lower,
    });

    const machiningRange = calculateAverage(
      machiningTemperatureRange.higher,
      machiningTemperatureRange.lower,
    );

    const compressionRange = calculateAverage(
      compressionTemperatureRange.higher,
      compressionTemperatureRange.lower,
    );

    const higherAggregateTemperature = Math.min(
      machiningTemperatureRange.higher + 15,
      177,
    );

    const lowerAggregateTemperature = Math.min(
      machiningTemperatureRange.lower + 15,
      177,
    );

    const aggregateRange = calculateAverage(
      higherAggregateTemperature,
      lowerAggregateTemperature,
    );

    return {
      machiningTemperatureRange: machiningRange,
      compressionTemperatureRange: compressionRange,
      aggregateTemperatureRange: aggregateRange,
    };
  }

  async saveStep4Data(body: any, userId: string) {
    this.logger.log(
      'save marshall binder trial step > [body]',
      { body },
    );

    const { name, ...binderTrialWithoutName } = body.binderTrialData;

    const marshallExists: any = await this.marshallRepository.findOne(
      name,
      userId,
    );

    const marshallWithBinderTrial = {
      ...marshallExists._doc,
      binderTrialData: binderTrialWithoutName,
    };

    await this.marshallModel.updateOne(
      { _id: marshallExists._doc._id },
      marshallWithBinderTrial,
    );

    if (marshallExists._doc.generalData.step < 4) {
      await this.marshallRepository.saveStep(marshallExists, 4);
    }

    return true;
  }
}
