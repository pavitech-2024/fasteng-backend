import { Model } from 'mongoose';
import { MaterialsRepository } from '../../../../../modules/asphalt/materials/repository';
import { MarshallRepository } from '../repository';
import { MarshallDocument } from '../schemas';
export declare class MaterialSelection_Marshall_Service {
    private readonly marshallModel;
    private readonly materialRepository;
    private readonly marshallRepository;
    private readonly logger;
    constructor(marshallModel: Model<MarshallDocument>, materialRepository: MaterialsRepository, marshallRepository: MarshallRepository);
    getMaterials(userId: string): Promise<import("../../../materials/schemas").Material[]>;
    saveMaterials(body: any, userId: string): Promise<boolean>;
}
