import { MarshallInitDto } from '../dto/marshall-init.dto';
import { MarshallStep3Dto } from '../dto/step-3-marshall.dto';
import { Marshall } from '../schemas';
import { MarshallRepository } from '../repository';
import { GeneralData_Marshall_Service } from './general-data.marshall.service';
import { MaterialSelection_Marshall_Service } from './material-selection.marshall.service';
import { GranulometryComposition_Marshall_Service } from './granulometry-composition.marshall.service';
import { SetBinderTrial_Marshall_Service } from './initial-binder-trial.service';
import { MaximumMixtureDensity_Marshall_Service } from './maximumMixtureDensity.service';
import { VolumetricParameters_Marshall_Service } from './volumetric-parameters.service';
import { OptimumBinderContent_Marshall_Service } from './optimum-binder.marshall.service';
import { ConfirmCompression_Marshall_Service } from './confirm-compression.marshall.service';
export declare class MarshallService {
    private readonly marshallRepository;
    private readonly generalDataService;
    private readonly materialSelectionService;
    private readonly granulometryCompositionService;
    private readonly setBinderTrialService;
    private readonly maximumMixtureDensityService;
    private readonly volumetricParametersService;
    private readonly optimumBinderService;
    private readonly confirmCompressionService;
    private readonly logger;
    constructor(marshallRepository: MarshallRepository, generalDataService: GeneralData_Marshall_Service, materialSelectionService: MaterialSelection_Marshall_Service, granulometryCompositionService: GranulometryComposition_Marshall_Service, setBinderTrialService: SetBinderTrial_Marshall_Service, maximumMixtureDensityService: MaximumMixtureDensity_Marshall_Service, volumetricParametersService: VolumetricParameters_Marshall_Service, optimumBinderService: OptimumBinderContent_Marshall_Service, confirmCompressionService: ConfirmCompression_Marshall_Service);
    private handleError;
    private getDnitBandValues;
    getAllDosages(userId: string): Promise<Marshall[]>;
    verifyInitMarshall(body: MarshallInitDto, userId: string): Promise<{
        success: boolean;
        dosage: import("mongoose").Document<unknown, {}, Marshall> & Marshall & Required<{
            _id: string;
        }>;
    } | {
        success: boolean;
        error: {
            status: any;
            name: any;
            message: any;
        };
    }>;
    getUserMaterials(userId: string): Promise<{
        success: boolean;
        error: {
            status: any;
            name: any;
            message: any;
        };
    } | {
        materials: import("../../../materials/schemas").Material[];
        success: boolean;
    }>;
    getDosageById(dosageId: string): Promise<{
        success: boolean;
        error: {
            status: any;
            name: any;
            message: any;
        };
    } | {
        dosage: import("mongoose").Document<unknown, {}, Marshall> & Marshall & Required<{
            _id: string;
        }>;
        success: boolean;
    }>;
    saveMaterialSelectionStep(body: any, userId: string): Promise<{
        success: boolean;
        error: {
            status: any;
            name: any;
            message: any;
        };
    } | {
        success: boolean;
    }>;
    calculateStep3Data(body: any): Promise<{
        success: boolean;
        error: {
            status: any;
            name: any;
            message: any;
        };
    } | {
        data: {
            percentsOfMaterials: any[][];
            sumOfPercents: any[];
            pointsOfCurve: any[][];
            table_data: any;
            projections: any;
            bands: any;
        };
        success: boolean;
    }>;
    getStep3Data(body: MarshallStep3Dto): Promise<{
        success: boolean;
        error: {
            status: any;
            name: any;
            message: any;
        };
    } | {
        data: {
            dnitBands: {
                higher: any;
                lower: any;
            };
            table_data: {
                table_column_headers: string[];
                table_rows: any[];
            };
            project: any[];
            graphData: any[];
        };
        success: boolean;
    }>;
    calculateGranulometry(body: any): Promise<{
        success: boolean;
        error: {
            status: any;
            name: any;
            message: any;
        };
    } | {
        data: {
            percentsOfMaterials: any[][];
            sumOfPercents: any[];
            pointsOfCurve: any[][];
            table_data: any;
            projections: any;
            bands: any;
        };
        success: boolean;
    }>;
    saveStep3Data(body: any, userId: string): Promise<{
        success: boolean;
        error: {
            status: any;
            name: any;
            message: any;
        };
    } | {
        success: boolean;
    }>;
    calculateStep4Data(body: any): Promise<{
        success: boolean;
        error: {
            status: any;
            name: any;
            message: any;
        };
    } | {
        data: {
            percentsOfDosage: {
                material?: string;
                value: number;
                trial: string;
            }[][];
            bandsOfTemperatures: any;
            newPercentOfDosage: number[][];
        };
        success: boolean;
    }>;
    saveStep4Data(body: any, userId: string): Promise<{
        success: boolean;
        error: {
            status: any;
            name: any;
            message: any;
        };
    } | {
        success: boolean;
    }>;
    getIndexesOfMissesSpecificGravity(aggregates: any): Promise<{
        success: boolean;
        error: {
            status: any;
            name: any;
            message: any;
        };
    } | {
        data: {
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
        };
        success: boolean;
    }>;
    calculateDmtData(body: any): Promise<{
        success: boolean;
        error: {
            status: any;
            name: any;
            message: any;
        };
    } | {
        data: {
            maxSpecificGravity: any;
            method: any;
            listOfSpecificGravities: any;
        };
        success: boolean;
    }>;
    calculateGmmData(body: any): Promise<{
        success: boolean;
        error: {
            status: any;
            name: any;
            message: any;
        };
    } | {
        data: {
            maxSpecificGravity: {
                lessOne: any;
                lessHalf: any;
                normal: any;
                plusHalf: any;
                plusOne: any;
            };
            method: string;
            listOfSpecificGravities: any[];
        };
        success: boolean;
    }>;
    calculateRiceTest(body: any): Promise<{
        success: boolean;
        error: {
            status: any;
            name: any;
            message: any;
        };
    } | {
        data: {
            maxSpecificGravity: any;
            method: string;
        };
        success: boolean;
    }>;
    saveMistureMaximumDensityData(body: any, userId: string): Promise<{
        success: boolean;
        error: {
            status: any;
            name: any;
            message: any;
        };
    } | {
        success: boolean;
    }>;
    setVolumetricParameters(body: any): Promise<{
        success: boolean;
        error: {
            status: any;
            name: any;
            message: any;
        };
    } | {
        data: {
            volumetricParameters: import("./volumetric-parameters.service").VolumetricParametersResult;
        };
        success: boolean;
    }>;
    saveVolumetricParametersData(body: any, userId: string): Promise<{
        success: boolean;
        error: {
            status: any;
            name: any;
            message: any;
        };
    } | {
        success: boolean;
    }>;
    setOptimumBinderContentData(body: any): Promise<{
        success: boolean;
        error: {
            status: any;
            name: any;
            message: any;
        };
    } | {
        data: {
            optimumBinder: {
                rbv: string[][];
                vv: string[][];
                sg: string[][];
                gmb: string[][];
                stability: string[][];
                vam: string[][];
            };
        };
        success: boolean;
    }>;
    setOptimumBinderContentDosageGraph(body: any): Promise<{
        success: boolean;
        error: {
            status: any;
            name: any;
            message: any;
        };
    } | {
        data: {
            optimumBinderDosageGraph: {
                pointsOfCurveDosage: number[][];
                optimumContent: number;
                confirmedPercentsOfDosage: number[];
                curveRBV: import("./optimum-binder.marshall.service").LinearEquation;
                curveVv: import("./optimum-binder.marshall.service").LinearEquation;
            };
        };
        success: boolean;
    }>;
    getOptimumBinderExpectedParameters(body: any): Promise<{
        success: boolean;
        error: {
            status: any;
            name: any;
            message: any;
        };
    } | {
        data: {
            expectedParameters: {
                Vv: number;
                RBV: number;
                Vam: number;
                Gmb: number;
                newMaxSpecificGravity: number;
            };
        };
        success: boolean;
    }>;
    saveStep7Data(body: any, userId: string): Promise<{
        success: boolean;
        error: {
            status: any;
            name: any;
            message: any;
        };
    } | {
        success: boolean;
    }>;
    confirmSpecificGravity(body: any): Promise<{
        success: boolean;
        error: {
            status: any;
            name: any;
            message: any;
        };
    } | {
        data: {
            confirmedSpecificGravity: {
                result: any;
                type: string;
            };
        };
        success: boolean;
    }>;
    confirmVolumetricParameters(body: any): Promise<{
        success: boolean;
        error: {
            status: any;
            name: any;
            message: any;
        };
    } | {
        data: {
            confirmedVolumetricParameters: {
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
            };
        };
        success: boolean;
    }>;
    saveStep8Data(body: any, userId: string): Promise<{
        success: boolean;
        error: {
            status: any;
            name: any;
            message: any;
        };
    } | {
        success: boolean;
    }>;
    saveMarshallDosage(body: any, userId: string): Promise<{
        success: boolean;
        error: {
            status: any;
            name: any;
            message: any;
        };
    } | {
        success: boolean;
    }>;
    deleteMarshallDosage(id: string): Promise<{
        success: boolean;
        error: {
            status: any;
            name: any;
            message: any;
        };
    } | {
        success: boolean;
    }>;
}
