import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { DATABASE_CONNECTION } from '../../../../../infra/mongoose/database.config';
import { MaterialsRepository } from '../../../../../modules/asphalt/materials/repository';
import { MarshallRepository } from '../repository';
import { Marshall, MarshallDocument } from '../schemas';

@Injectable()
export class MaterialSelection_Marshall_Service {
  private readonly logger = new Logger(MaterialSelection_Marshall_Service.name);

  constructor(
    @InjectModel(Marshall.name, DATABASE_CONNECTION.ASPHALT)
    private readonly marshallModel: Model<MarshallDocument>,
    private readonly materialRepository: MaterialsRepository,
    private readonly marshallRepository: MarshallRepository,
  ) {}

  async getMaterials(userId: string) {
    this.logger.log('get materials on material-selection.marshall.service.ts', {
      userId,
    });

    return this.materialRepository.findByUserId({ userId });
  }

  async saveMaterials(body: any, userId: string) {
    this.logger.log(
      'save marshall materials step on material-selection.marshall.service.ts',
      { body },
    );

    const { name, ...materialDataWithoutName } = body.materialSelectionData;

    const marshallExists = await this.marshallRepository.findOne(name, userId);

    const marshallWithMaterials = {
  ...marshallExists.toObject(),
  materialSelectionData: materialDataWithoutName,
};

await this.marshallModel.updateOne(
  { _id: marshallExists._id },
  marshallWithMaterials,
);

if (marshallExists.generalData.step < 2) {
  await this.marshallRepository.saveStep(
  { _id: marshallExists._id } as Pick<MarshallDocument, '_id'>,
  2,
);
}

    return true;
  }
}
