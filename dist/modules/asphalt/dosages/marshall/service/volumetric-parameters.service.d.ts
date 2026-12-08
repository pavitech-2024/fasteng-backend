import { Model } from 'mongoose';
import { MarshallRepository } from '../repository';
import { MarshallDocument } from '../schemas';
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
export interface VolumetricParametersResult {
    pointsOfCurveDosageVv: {
        x: number;
        y: number;
    }[];
    pointsOfCurveDosageRBV: {
        x: number;
        y: number;
    }[];
    volumetricParameters: any[];
}
export declare class VolumetricParameters_Marshall_Service {
    private readonly marshallModel;
    private readonly marshallRepository;
    private readonly logger;
    private readonly waterTemperatures;
    constructor(marshallModel: Model<MarshallDocument>, marshallRepository: MarshallRepository);
    setVolumetricParameters(body: any): Promise<VolumetricParametersResult>;
    private getErrorMessage;
    private getAsphaltContentData;
    private isValidSampleData;
    private calculateAverage;
    private calculateSampleMassData;
    private processVolumetricParameters;
    calculateVolumetricParameters(samplesData: SampleData): Promise<VolumetricParametersResult>;
    confirmVolumetricParameters(body: any): Promise<{
        valuesOfVolumetricParameters: any;
        asphaltContent: any;
        quantitative: any;
        values: {
            volumeVoids: number;
            apparentBulkSpecificGravity: number;
            voidsFilledAsphalt: number;
            aggregateVolumeVoids: number;
            ratioBitumenVoid: number;
            stability: number;
            fluency: number;
            indirectTensileStrength: number;
        };
    }>;
    temperaturesOfWater(name: string): number | undefined;
    saveVolumetricParametersData(body: any, userId: string): Promise<boolean>;
}
export {};
