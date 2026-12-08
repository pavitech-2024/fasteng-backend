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
var __rest = (this && this.__rest) || function (s, e) {
    var t = {};
    for (var p in s) if (Object.prototype.hasOwnProperty.call(s, p) && e.indexOf(p) < 0)
        t[p] = s[p];
    if (s != null && typeof Object.getOwnPropertySymbols === "function")
        for (var i = 0, p = Object.getOwnPropertySymbols(s); i < p.length; i++) {
            if (e.indexOf(p[i]) < 0 && Object.prototype.propertyIsEnumerable.call(s, p[i]))
                t[p[i]] = s[p[i]];
        }
    return t;
};
var VolumetricParameters_Marshall_Service_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.VolumetricParameters_Marshall_Service = void 0;
const common_1 = require("@nestjs/common");
const mongoose_1 = require("@nestjs/mongoose");
const mongoose_2 = require("mongoose");
const database_config_1 = require("../../../../../infra/mongoose/database.config");
const repository_1 = require("../repository");
const schemas_1 = require("../schemas");
let VolumetricParameters_Marshall_Service = VolumetricParameters_Marshall_Service_1 = class VolumetricParameters_Marshall_Service {
    constructor(marshallModel, marshallRepository) {
        this.marshallModel = marshallModel;
        this.marshallRepository = marshallRepository;
        this.logger = new common_1.Logger(VolumetricParameters_Marshall_Service_1.name);
        this.waterTemperatures = {
            '15°C - 0.9991': 0.9991,
            '16°C - 0.9989': 0.9989,
            '17°C - 0.9988': 0.9988,
            '18°C - 0.9986': 0.9986,
            '19°C - 0.9984': 0.9984,
            '20°C - 0.9982': 0.9982,
            '21°C - 0.9980': 0.998,
            '22°C - 0.9978': 0.9978,
            '23°C - 0.9975': 0.9975,
            '24°C - 0.9973': 0.9973,
            '25°C - 0.9970': 0.997,
            '26°C - 0.9968': 0.9968,
            '27°C - 0.9965': 0.9965,
            '28°C - 0.9962': 0.9962,
            '29°C - 0.9959': 0.9959,
            '30°C - 0.9956': 0.9956,
        };
    }
    setVolumetricParameters(body) {
        return __awaiter(this, void 0, void 0, function* () {
            var _a;
            try {
                this.logger.log('Received data in setVolumetricParameters', { body });
                const { maxSpecificGravity } = body;
                const method = maxSpecificGravity === null || maxSpecificGravity === void 0 ? void 0 : maxSpecificGravity.method;
                this.logger.log(`Detected specific gravity method: ${method}`);
                if (method !== 'DMT' && method !== 'GMM') {
                    throw new Error(`Invalid or missing specific gravity method: ${method}`);
                }
                const maxSpecificGravityData = (_a = maxSpecificGravity === null || maxSpecificGravity === void 0 ? void 0 : maxSpecificGravity.results) !== null && _a !== void 0 ? _a : maxSpecificGravity === null || maxSpecificGravity === void 0 ? void 0 : maxSpecificGravity.result;
                if (!maxSpecificGravityData) {
                    throw new Error(`${method}: maxSpecificGravity results not found`);
                }
                return this.processVolumetricParameters(body.volumetricParametersData, body.trial, body.temperatureOfWater, maxSpecificGravityData);
            }
            catch (error) {
                this.logger.error('Failed to set volumetric parameters', error);
                throw new Error(`Failed to set volumetric parameters: ${this.getErrorMessage(error)}`);
            }
        });
    }
    getErrorMessage(error) {
        return error instanceof Error
            ? error.message
            : String(error);
    }
    getAsphaltContentData(asphaltContent, binderTrial, maxSpecificGravityData) {
        const asphaltContents = {
            lessOne: {
                increment: -1,
                gravityKey: 'lessOne',
            },
            lessHalf: {
                increment: -0.5,
                gravityKey: 'lessHalf',
            },
            normal: {
                increment: 0,
                gravityKey: 'normal',
            },
            plusHalf: {
                increment: 0.5,
                gravityKey: 'plusHalf',
            },
            plusOne: {
                increment: 1,
                gravityKey: 'plusOne',
            },
        };
        const contentData = asphaltContents[asphaltContent];
        if (!contentData) {
            throw new Error(`Invalid asphalt content: ${asphaltContent}`);
        }
        return {
            asphaltContentResult: binderTrial + contentData.increment,
            maxSpecificGravity: maxSpecificGravityData[contentData.gravityKey],
        };
    }
    isValidSampleData(value) {
        if (!Array.isArray(value)) {
            return false;
        }
        return value.every((sample) => {
            if (typeof sample !== 'object' || sample === null) {
                return false;
            }
            const data = sample;
            return (typeof data.dryMass === 'number' &&
                typeof data.drySurfaceSaturatedMass === 'number' &&
                typeof data.submergedMass === 'number' &&
                typeof data.stability === 'number' &&
                typeof data.fluency === 'number' &&
                typeof data.diametricalCompressionStrength === 'number' &&
                Object.values(data).every((field) => field !== null && field !== undefined));
        });
    }
    calculateAverage(values, ignoreZero = false) {
        const filteredValues = values.filter((value) => value !== null &&
            value !== undefined &&
            (!ignoreZero || value !== 0));
        if (!filteredValues.length) {
            return 0;
        }
        const sum = filteredValues.reduce((acc, value) => acc + value, 0);
        return sum / filteredValues.length;
    }
    calculateSampleMassData(samples) {
        return {
            sumOfDryMass: samples.reduce((acc, sample) => acc + sample.dryMass, 0),
            sumOfSaturatedMass: samples.reduce((acc, sample) => acc + sample.drySurfaceSaturatedMass, 0),
            sumOfSubmergedMass: samples.reduce((acc, sample) => acc + sample.submergedMass, 0),
            stability: this.calculateAverage(samples.map((sample) => sample.stability), true),
            fluency: this.calculateAverage(samples.map((sample) => sample.fluency), true),
            diametricalCompressionStrength: this.calculateAverage(samples.map((sample) => sample.diametricalCompressionStrength), true),
        };
    }
    processVolumetricParameters(volumetricParametersData, binderTrial, temperatureOfWater, maxSpecificGravityData) {
        return __awaiter(this, void 0, void 0, function* () {
            const pointsOfCurveDosageVv = [];
            const pointsOfCurveDosageRBV = [];
            const volumetricParameters = [];
            const validContents = [];
            for (const [key, samples] of Object.entries(volumetricParametersData)) {
                if (this.isValidSampleData(samples)) {
                    validContents.push([key, samples]);
                }
            }
            this.logger.log(`Processed asphalt contents: ${validContents.length}`, {
                contents: validContents.map(([key]) => key),
            });
            for (const [asphaltContent, samples] of validContents) {
                const { asphaltContentResult, maxSpecificGravity, } = this.getAsphaltContentData(asphaltContent, binderTrial, maxSpecificGravityData);
                this.logger.log(`Processing asphalt content: ${asphaltContent}`, {
                    binderContent: asphaltContentResult,
                    maxSpecificGravity,
                });
                const massData = this.calculateSampleMassData(samples);
                const sampleData = Object.assign(Object.assign({}, massData), { asphaltContent: asphaltContentResult, temperatureOfWater,
                    maxSpecificGravity });
                const result = yield this.calculateVolumetricParameters(sampleData);
                pointsOfCurveDosageVv.push(...result.pointsOfCurveDosageVv);
                pointsOfCurveDosageRBV.push(...result.pointsOfCurveDosageRBV);
                volumetricParameters.push(...result.volumetricParameters);
            }
            this.logger.log('Volumetric parameters calculated successfully', {
                pointsVv: pointsOfCurveDosageVv.length,
                pointsRBV: pointsOfCurveDosageRBV.length,
                parameters: volumetricParameters.length,
            });
            return {
                volumetricParameters,
                pointsOfCurveDosageRBV,
                pointsOfCurveDosageVv,
            };
        });
    }
    calculateVolumetricParameters(samplesData) {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                const { asphaltContent, sumOfSaturatedMass, sumOfDryMass, sumOfSubmergedMass, stability, fluency, diametricalCompressionStrength, temperatureOfWater, maxSpecificGravity, } = samplesData;
                const samplesVolumes = sumOfSaturatedMass - sumOfSubmergedMass;
                const apparentBulkSpecificGravity = (sumOfDryMass / samplesVolumes) * temperatureOfWater;
                const volumeVoids = (maxSpecificGravity - apparentBulkSpecificGravity) /
                    maxSpecificGravity;
                const voidsFilledAsphalt = (apparentBulkSpecificGravity * asphaltContent) / 102.7;
                const aggregateVolumeVoids = volumeVoids + voidsFilledAsphalt;
                const ratioBitumenVoid = voidsFilledAsphalt / aggregateVolumeVoids;
                const values = {
                    volumeVoids,
                    apparentBulkSpecificGravity,
                    voidsFilledAsphalt,
                    aggregateVolumeVoids,
                    ratioBitumenVoid,
                    fluency,
                    stability,
                    diametricalCompressionStrength,
                    maxSpecificGravity,
                };
                return {
                    volumetricParameters: [
                        {
                            asphaltContent,
                            values,
                        },
                    ],
                    pointsOfCurveDosageVv: [
                        {
                            x: asphaltContent,
                            y: volumeVoids,
                        },
                    ],
                    pointsOfCurveDosageRBV: [
                        {
                            x: asphaltContent,
                            y: ratioBitumenVoid,
                        },
                    ],
                };
            }
            catch (error) {
                this.logger.error('Failed to calculate volumetric parameters', error);
                throw new Error(`Failed to calculate volumetric parameters: ${this.getErrorMessage(error)}`);
            }
        });
    }
    confirmVolumetricParameters(body) {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                const { valuesOfVolumetricParameters, confirmedSpecificGravity, optimumContent, confirmedPercentsOfDosage, listOfSpecificGravities, temperatureOfWater, } = body;
                const dryMass = this.calculateAverage(valuesOfVolumetricParameters.map((sample) => sample.dryMass));
                const saturatedMass = this.calculateAverage(valuesOfVolumetricParameters.map((sample) => sample.drySurfaceSaturatedMass));
                const submergedMass = this.calculateAverage(valuesOfVolumetricParameters.map((sample) => sample.submergedMass));
                const stability = this.calculateAverage(valuesOfVolumetricParameters.map((sample) => sample.stability), true);
                const fluency = this.calculateAverage(valuesOfVolumetricParameters.map((sample) => sample.fluency), true);
                const indirectTensileStrength = this.calculateAverage(valuesOfVolumetricParameters
                    .filter((sample) => sample.indirectTensileStrength !== 0)
                    .map((sample) => sample.diametricalCompressionStrength), true);
                const samplesVolumes = saturatedMass - submergedMass;
                const apparentBulkSpecificGravity = (dryMass / samplesVolumes) * temperatureOfWater;
                const volumeVoids = (confirmedSpecificGravity - apparentBulkSpecificGravity) /
                    confirmedSpecificGravity;
                const voidsFilledAsphalt = (apparentBulkSpecificGravity * optimumContent) / 102.7;
                const aggregateVolumeVoids = volumeVoids + voidsFilledAsphalt;
                const ratioBitumenVoid = voidsFilledAsphalt / aggregateVolumeVoids;
                const quantitative = confirmedPercentsOfDosage.map((percent, index) => (confirmedSpecificGravity * percent * 10) /
                    1000 /
                    listOfSpecificGravities[index]);
                quantitative.unshift(optimumContent * 10 * confirmedSpecificGravity);
                return {
                    valuesOfVolumetricParameters,
                    asphaltContent: optimumContent,
                    quantitative,
                    values: {
                        volumeVoids,
                        apparentBulkSpecificGravity,
                        voidsFilledAsphalt,
                        aggregateVolumeVoids,
                        ratioBitumenVoid,
                        stability,
                        fluency,
                        indirectTensileStrength,
                    },
                };
            }
            catch (error) {
                this.logger.error('Failed to confirm volumetric parameters', error);
                throw new Error(`Failed to confirm volumetric parameters: ${this.getErrorMessage(error)}`);
            }
        });
    }
    temperaturesOfWater(name) {
        return this.waterTemperatures[name];
    }
    saveVolumetricParametersData(body, userId) {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                this.logger.log('Saving Marshall volumetric parameters step', { body });
                const _a = body.volumetricParametersData, { name } = _a, volumetricParametersWithoutName = __rest(_a, ["name"]);
                const marshallExists = yield this.marshallRepository.findOne(name, userId);
                const marshallWithVolumetricParameters = Object.assign(Object.assign({}, marshallExists._doc), { volumetricParametersData: volumetricParametersWithoutName });
                yield this.marshallModel.updateOne({ _id: marshallExists._doc._id }, marshallWithVolumetricParameters);
                if (marshallExists._doc.generalData.step < 6) {
                    yield this.marshallRepository.saveStep(marshallExists, 6);
                }
                return true;
            }
            catch (error) {
                this.logger.error('Failed to save Marshall volumetric parameters data', error);
                throw error;
            }
        });
    }
};
exports.VolumetricParameters_Marshall_Service = VolumetricParameters_Marshall_Service;
exports.VolumetricParameters_Marshall_Service = VolumetricParameters_Marshall_Service = VolumetricParameters_Marshall_Service_1 = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, mongoose_1.InjectModel)(schemas_1.Marshall.name, database_config_1.DATABASE_CONNECTION.ASPHALT)),
    __metadata("design:paramtypes", [mongoose_2.Model,
        repository_1.MarshallRepository])
], VolumetricParameters_Marshall_Service);
//# sourceMappingURL=volumetric-parameters.service.js.map