import { Model } from 'mongoose';
import { ViscosityRotationalRepository } from '../../../essays/viscosityRotational/repository';
import { MarshallRepository } from '../repository';
import { MarshallDocument } from '../schemas';
export declare class SetBinderTrial_Marshall_Service {
    private readonly marshallModel;
    private readonly viscosityRepository;
    private readonly marshallRepository;
    private readonly logger;
    constructor(marshallModel: Model<MarshallDocument>, viscosityRepository: ViscosityRotationalRepository, marshallRepository: MarshallRepository);
    calculateInitlaBinderTrial(body: any): Promise<{
        result: {
            bandsOfTemperatures: any;
            percentsOfDosage: {
                material?: string;
                value: number;
                trial: string;
            }[][];
            newPercentOfDosage: number[][];
        };
    }>;
    getBandsOfTemperatures(binder: any): Promise<any>;
    saveStep4Data(body: any, userId: string): Promise<boolean>;
}
