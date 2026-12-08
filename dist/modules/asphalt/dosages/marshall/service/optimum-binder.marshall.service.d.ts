import { Model } from 'mongoose';
import { MarshallRepository } from '../repository';
import { MarshallDocument } from '../schemas';
interface CurvePoint {
    x: number;
    y: number;
}
export interface LinearEquation {
    a: number;
    b: number;
}
export declare class OptimumBinderContent_Marshall_Service {
    private readonly marshallModel;
    private readonly marshallRepository;
    private readonly logger;
    constructor(marshallModel: Model<MarshallDocument>, marshallRepository: MarshallRepository);
    setOptimumBinderContentData(body: any): Promise<{
        rbv: string[][];
        vv: string[][];
        sg: string[][];
        gmb: string[][];
        stability: string[][];
        vam: string[][];
    }>;
    plotDosageGraph(dnitBands: string, volumetricParameters: any, binderTrial: number, percentsOfDosage: number[]): Promise<{
        pointsOfCurveDosage: number[][];
        optimumContent: number;
        confirmedPercentsOfDosage: number[];
        curveRBV: LinearEquation;
        curveVv: LinearEquation;
    }>;
    private extractPercentsOfDosage;
    confirmPercentsOfDosage(percentageInputs: any[], optimumContent: number): Promise<number[]>;
    getExpectedParameters(body: any): Promise<{
        Vv: number;
        RBV: number;
        Vam: number;
        Gmb: number;
        newMaxSpecificGravity: number;
    }>;
    calculateContentVv(y: number, curveVv: LinearEquation): number;
    calculateContentRBV(y: number, curveRBV: LinearEquation): number;
    calculateVv(x: number, curveVv: LinearEquation): number;
    calculateRBV(x: number, curveRBV: LinearEquation): number;
    calculateEquationVv(data: CurvePoint[]): LinearEquation;
    calculateEquationRBV(data: CurvePoint[]): LinearEquation;
    calculateEquation(data: CurvePoint[]): LinearEquation;
    calculateVv4(x1: number, y1: number, x2: number, y2: number): number;
    private sumXY;
    private sumX;
    private sumY;
    private sumPow2X;
    private yBar;
    private xBar;
    saveStep7Data(body: any, userId: string): Promise<boolean>;
}
export {};
