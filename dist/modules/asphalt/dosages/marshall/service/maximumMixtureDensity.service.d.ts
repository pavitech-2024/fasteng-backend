import { Model } from 'mongoose';
import { MarshallRepository } from '../repository';
import { MarshallDocument } from '../schemas';
import { SpecifyMassRepository } from '../../../essays/specifyMass/repository';
export declare class MaximumMixtureDensity_Marshall_Service {
    private readonly marshallModel;
    private readonly marshallRepository;
    private readonly specificMassRepository;
    private readonly logger;
    constructor(marshallModel: Model<MarshallDocument>, marshallRepository: MarshallRepository, specificMassRepository: SpecifyMassRepository);
    private getErrorMessage;
    getIndexesOfMissesSpecificGravity(aggregates: any[]): Promise<{
        missesSpecificGravity: ({
            value: number;
            _id: any;
            name: any;
            hasRealData: boolean;
            status: string;
            materialType?: undefined;
        } | {
            value: number;
            _id: string;
            name: string;
            materialType: "coarseAggregate" | "fineAggregate" | "filler" | "asphaltBinder" | "CAP" | "other";
            hasRealData: boolean;
            status: string;
        })[];
        summary: {
            totalAggregates: number;
            foundInDb: number;
            hasRealData: number;
            usingFallback: number;
        };
    }>;
    calculateDmtData(body: any): Promise<any>;
    calculateGmmData(body: any): Promise<{
        maxSpecificGravity: {
            result: {
                lessOne: any;
                lessHalf: any;
                normal: any;
                plusHalf: any;
                plusOne: any;
            };
            method: string;
        };
        listOfSpecificGravities: any[];
    }>;
    calculateRiceTest(body: any): Promise<any>;
    saveMistureMaximumDensityData(body: any, userId: string): Promise<boolean>;
}
