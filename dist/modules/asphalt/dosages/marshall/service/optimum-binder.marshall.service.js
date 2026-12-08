"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
var OptimumBinderContent_Marshall_Service_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.OptimumBinderContent_Marshall_Service = void 0;
const common_1 = require("@nestjs/common");
const mongoose_1 = require("@nestjs/mongoose");
const mongoose_2 = require("mongoose");
const database_config_1 = require("../../../../../infra/mongoose/database.config");
const repository_1 = require("../repository");
const schemas_1 = require("../schemas");
let OptimumBinderContent_Marshall_Service = OptimumBinderContent_Marshall_Service_1 = class OptimumBinderContent_Marshall_Service {
    constructor(marshallModel, marshallRepository) {
        this.marshallModel = marshallModel;
        this.marshallRepository = marshallRepository;
        this.logger = new common_1.Logger(OptimumBinderContent_Marshall_Service_1.name);
    }
    setOptimumBinderContentData(body) {
        return __awaiter(this, void 0, void 0, function* () {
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
            }
            catch (error) {
                this.logger.error('Failed to set optimum binder content graphs.', error);
                throw new Error('Failed to set optimum binder content graphs.');
            }
        });
    }
    plotDosageGraph(dnitBands, volumetricParameters, binderTrial, percentsOfDosage) {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                this.logger.log('Setting dosage graph on optimum-binder.marshall.service.ts', {
                    dnitBands,
                    volumetricParameters,
                    binderTrial,
                });
                const { pointsOfCurveDosageRBV, pointsOfCurveDosageVv, } = volumetricParameters;
                const curveRBV = this.calculateEquationRBV(pointsOfCurveDosageRBV);
                const curveVv = this.calculateEquationVv(pointsOfCurveDosageVv);
                const pointsOfCurveDosage = [-1, -0.5, 0, 0.5, 1].map((increment) => {
                    const asphaltContent = binderTrial + increment;
                    return [
                        asphaltContent,
                        this.calculateVv(asphaltContent, curveVv) * 100,
                        this.calculateRBV(asphaltContent, curveRBV) * 100,
                    ];
                });
                const optimumContent = this.calculateVv4(binderTrial - 1, this.calculateVv(binderTrial - 1, curveVv), binderTrial - 0.5, this.calculateVv(binderTrial - 0.5, curveVv));
                const confirmedPercentsOfDosage = yield this.confirmPercentsOfDosage(percentsOfDosage, optimumContent);
                return {
                    pointsOfCurveDosage,
                    optimumContent,
                    confirmedPercentsOfDosage,
                    curveRBV,
                    curveVv,
                };
            }
            catch (error) {
                this.logger.error('Failed to set optimum binder dosage graph.', error);
                throw new Error('Failed to set optimum binder dosage graph.');
            }
        });
    }
    extractPercentsOfDosage(percentageInputs) {
        const percentagesById = new Map();
        Object.entries(percentageInputs[0]).forEach(([key, value]) => {
            const id = key.split('_')[1];
            percentagesById.set(id, value);
        });
        return Array.from(percentagesById.values());
    }
    confirmPercentsOfDosage(percentageInputs, optimumContent) {
        return __awaiter(this, void 0, void 0, function* () {
            const percentsOfDosage = this.extractPercentsOfDosage(percentageInputs);
            return percentsOfDosage.map((percent) => (100 - optimumContent) * (percent / 100));
        });
    }
    getExpectedParameters(body) {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                const { optimumContent, maxSpecificGravity, listOfSpecificGravities, trial: trialAsphaltContent, confirmedPercentsOfDosage, curveVv, curveRBV, } = body;
                let newMaxSpecificGravity;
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
                    const data = GMMs.reduce((points, gmm, index) => {
                        if (gmm) {
                            points.push({
                                x: contents[index],
                                y: gmm,
                            });
                        }
                        return points;
                    }, []);
                    const coefficients = this.calculateEquation(data);
                    newMaxSpecificGravity =
                        coefficients.a * optimumContent + coefficients.b;
                }
                else {
                    const denominator = confirmedPercentsOfDosage.reduce((acc, percent, index) => acc + percent / listOfSpecificGravities[index], 0);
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
            }
            catch (error) {
                this.logger.error('Failed to set optimum binder expected parameters.', error);
                throw new Error('Failed to set optimum binder expected parameters.');
            }
        });
    }
    calculateContentVv(y, curveVv) {
        return (y - curveVv.b) / curveVv.a;
    }
    calculateContentRBV(y, curveRBV) {
        return (y - curveRBV.b) / curveRBV.a;
    }
    calculateVv(x, curveVv) {
        return curveVv.a * x + curveVv.b;
    }
    calculateRBV(x, curveRBV) {
        return curveRBV.a * x + curveRBV.b;
    }
    calculateEquationVv(data) {
        return this.calculateEquation(data);
    }
    calculateEquationRBV(data) {
        return this.calculateEquation(data);
    }
    calculateEquation(data) {
        const length = data.length;
        const sumX = this.sumX(data);
        const sumY = this.sumY(data);
        const denominator = length * this.sumPow2X(data) - Math.pow(sumX, 2);
        const a = (length * this.sumXY(data) - sumX * sumY) /
            denominator;
        const b = this.yBar(data) - a * this.xBar(data);
        return { a, b };
    }
    calculateVv4(x1, y1, x2, y2) {
        const slope = (y2 - y1) / (x2 - x1);
        return ((0.04 - y1) / slope) + x1;
    }
    sumXY(data) {
        return data.reduce((acc, { x, y }) => acc + x * y, 0);
    }
    sumX(data) {
        return data.reduce((acc, { x }) => acc + x, 0);
    }
    sumY(data) {
        return data.reduce((acc, { y }) => acc + y, 0);
    }
    sumPow2X(data) {
        return data.reduce((acc, { x }) => acc + Math.pow(x, 2), 0);
    }
    yBar(data) {
        return this.sumY(data) / data.length;
    }
    xBar(data) {
        return this.sumX(data) / data.length;
    }
    saveStep7Data(body, userId) {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                this.logger.log('Saving Marshall optimum binder content step on optimum-binder.marshall.service.ts', { body });
                const { name } = body.optimumBinderContentData;
                const marshallExists = yield this.marshallRepository.findOne(name, userId);
                const optimumBinderContentWithoutName = Object.fromEntries(Object.entries(body.optimumBinderContentData).filter(([key]) => key !== 'name'));
                const marshallWithOptimumBinderContent = Object.assign(Object.assign({}, marshallExists._doc), { optimumBinderContentData: optimumBinderContentWithoutName });
                yield this.marshallModel.updateOne({ _id: marshallExists._doc._id }, marshallWithOptimumBinderContent);
                if (marshallExists._doc.generalData.step < 7) {
                    yield this.marshallRepository.saveStep(marshallExists, 7);
                }
                return true;
            }
            catch (error) {
                this.logger.error('Failed to save Marshall step 7 data.', error);
                throw error;
            }
        });
    }
};
exports.OptimumBinderContent_Marshall_Service = OptimumBinderContent_Marshall_Service;
exports.OptimumBinderContent_Marshall_Service = OptimumBinderContent_Marshall_Service = OptimumBinderContent_Marshall_Service_1 = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, mongoose_1.InjectModel)(schemas_1.Marshall.name, database_config_1.DATABASE_CONNECTION.ASPHALT)),
    __metadata("design:paramtypes", [mongoose_2.Model,
        repository_1.MarshallRepository])
], OptimumBinderContent_Marshall_Service);
//# sourceMappingURL=optimum-binder.marshall.service.js.map