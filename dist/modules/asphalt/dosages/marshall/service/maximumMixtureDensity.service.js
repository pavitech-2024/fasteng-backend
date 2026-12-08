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
var MaximumMixtureDensity_Marshall_Service_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.MaximumMixtureDensity_Marshall_Service = void 0;
const common_1 = require("@nestjs/common");
const mongoose_1 = require("@nestjs/mongoose");
const mongoose_2 = require("mongoose");
const database_config_1 = require("../../../../../infra/mongoose/database.config");
const repository_1 = require("../repository");
const schemas_1 = require("../schemas");
const repository_2 = require("../../../essays/specifyMass/repository");
let MaximumMixtureDensity_Marshall_Service = MaximumMixtureDensity_Marshall_Service_1 = class MaximumMixtureDensity_Marshall_Service {
    constructor(marshallModel, marshallRepository, specificMassRepository) {
        this.marshallModel = marshallModel;
        this.marshallRepository = marshallRepository;
        this.specificMassRepository = specificMassRepository;
        this.logger = new common_1.Logger(MaximumMixtureDensity_Marshall_Service_1.name);
    }
    getErrorMessage(error) {
        return error instanceof Error ? error.message : String(error);
    }
    getIndexesOfMissesSpecificGravity(aggregates) {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                if (!Array.isArray(aggregates) || aggregates.length === 0) {
                    throw new Error('Aggregates array is required and must not be empty');
                }
                this.logger.log(`Getting indexes for ${aggregates.length} aggregates`);
                const materials = aggregates.map((element) => element._id);
                const materialsData = yield Promise.all(materials.map((materialId) => this.specificMassRepository.findOne({
                    'generalData.material._id': materialId,
                })));
                const foundMaterials = materialsData.filter((material) => material !== null);
                this.logger.log(`Found ${foundMaterials.length} material records`);
                const missesSpecificGravity = materialsData.map((material, index) => {
                    var _a, _b, _c, _d;
                    const materialId = materials[index];
                    if (!material) {
                        this.logger.warn(`Material ${materialId} not found in SpecifyMass database`);
                        return {
                            value: 2.65,
                            _id: materialId,
                            name: ((_a = aggregates[index]) === null || _a === void 0 ? void 0 : _a.name) || `Material ${index + 1}`,
                            hasRealData: false,
                            status: 'not_found',
                        };
                    }
                    const results = material.results;
                    let bulkSpecifyMass = null;
                    if ((results === null || results === void 0 ? void 0 : results.bulk_specify_mass) !== undefined) {
                        bulkSpecifyMass = results.bulk_specify_mass;
                        this.logger.log(`Using bulk_specify_mass from results (direct): ${bulkSpecifyMass}`);
                    }
                    else if (((_b = results === null || results === void 0 ? void 0 : results.data) === null || _b === void 0 ? void 0 : _b.bulk_specify_mass) !== undefined) {
                        bulkSpecifyMass = results.data.bulk_specify_mass;
                        this.logger.log(`Using bulk_specify_mass from results.data: ${bulkSpecifyMass}`);
                    }
                    if (bulkSpecifyMass === null ||
                        bulkSpecifyMass === undefined ||
                        bulkSpecifyMass <= 0 ||
                        bulkSpecifyMass > 5) {
                        this.logger.warn(`Invalid or missing bulk_specify_mass for material: ${material._id}`);
                        bulkSpecifyMass = 2.65;
                    }
                    const materialType = (_d = (_c = material.generalData) === null || _c === void 0 ? void 0 : _c.material) === null || _d === void 0 ? void 0 : _d.type;
                    const hasRealData = bulkSpecifyMass !== 2.65 &&
                        bulkSpecifyMass > 0 &&
                        bulkSpecifyMass <= 5;
                    return {
                        value: bulkSpecifyMass,
                        _id: material._id.toString(),
                        name: material.generalData.material.name,
                        materialType,
                        hasRealData,
                        status: hasRealData ? 'real_data' : 'fallback',
                    };
                });
                this.logger.log(`Returning ${missesSpecificGravity.length} indexes`);
                return {
                    missesSpecificGravity,
                    summary: {
                        totalAggregates: aggregates.length,
                        foundInDb: foundMaterials.length,
                        hasRealData: missesSpecificGravity.filter((index) => index.hasRealData).length,
                        usingFallback: missesSpecificGravity.filter((index) => !index.hasRealData).length,
                    },
                };
            }
            catch (error) {
                const message = this.getErrorMessage(error);
                this.logger.error(`Error in getIndexesOfMissesSpecificGravity: ${message}`);
                if (error instanceof Error) {
                    this.logger.error(`Full error: ${error.stack}`);
                }
                throw new Error(`Failed to calculate max specific gravity: ${message}`);
            }
        });
    }
    calculateDmtData(body) {
        return __awaiter(this, void 0, void 0, function* () {
            var _a, _b;
            try {
                const { aggregates, percentsOfDosage, trial, missingSpecificGravity, } = body;
                this.logger.log('Calculating DMT data', {
                    aggregatesCount: aggregates === null || aggregates === void 0 ? void 0 : aggregates.length,
                    trial,
                    percentsOfDosageLength: percentsOfDosage === null || percentsOfDosage === void 0 ? void 0 : percentsOfDosage.length,
                    missingSpecificGravityCount: missingSpecificGravity === null || missingSpecificGravity === void 0 ? void 0 : missingSpecificGravity.length,
                });
                if (!trial) {
                    throw new Error('Trial é obrigatório');
                }
                if (!percentsOfDosage || percentsOfDosage.length === 0) {
                    throw new Error('PercentsOfDosage é obrigatório');
                }
                if (!aggregates || aggregates.length === 0) {
                    throw new Error('Aggregates é obrigatório');
                }
                const materials = aggregates.map((element) => element._id);
                const listOfMaterials = yield Promise.all(materials.map((materialId) => this.specificMassRepository.findOne({
                    'generalData.material._id': materialId,
                })));
                const listOfSpecificGravities = [];
                let denominadorLessOne = 0;
                let denominadorLessHalf = 0;
                let denominador = 0;
                let denominadorPlusHalf = 0;
                let denominadorPlusOne = 0;
                for (let i = 0; i < listOfMaterials.length; i++) {
                    const material = listOfMaterials[i];
                    const missingGravity = missingSpecificGravity === null || missingSpecificGravity === void 0 ? void 0 : missingSpecificGravity.find((item) => item._id === aggregates[i]._id);
                    if (missingGravity && missingGravity.hasRealData === false) {
                        listOfSpecificGravities[i] = Number(missingGravity.value);
                        this.logger.log(`Using frontend value for ${aggregates[i].name}: ${missingGravity.value}`);
                    }
                    else if (material) {
                        const materialType = (_b = (_a = material.generalData) === null || _a === void 0 ? void 0 : _a.material) === null || _b === void 0 ? void 0 : _b.type;
                        if (materialType === 'coarseAggregate' ||
                            materialType === 'fineAggregate') {
                            const experiment = yield this.specificMassRepository.findOne({
                                'generalData.material._id': material.generalData.material._id,
                            });
                            if (!experiment ||
                                !experiment.results ||
                                !experiment.results.bulk_specify_mass) {
                                throw new Error(`Material ${aggregates[i].name} não possui massa específica válida`);
                            }
                            listOfSpecificGravities[i] =
                                experiment.results.bulk_specify_mass;
                            this.logger.log(`Using database value for ${aggregates[i].name}: ${listOfSpecificGravities[i]}`);
                        }
                    }
                    else {
                        throw new Error(`Material ${aggregates[i].name} não encontrado e sem valor fornecido`);
                    }
                    const specificGravity = listOfSpecificGravities[i];
                    if (percentsOfDosage[i] &&
                        percentsOfDosage[i].length >= 5 &&
                        specificGravity) {
                        denominadorLessOne += percentsOfDosage[i][4] / specificGravity;
                        denominadorLessHalf += percentsOfDosage[i][3] / specificGravity;
                        denominador += percentsOfDosage[i][2] / specificGravity;
                        denominadorPlusHalf += percentsOfDosage[i][1] / specificGravity;
                        denominadorPlusOne += percentsOfDosage[i][0] / specificGravity;
                    }
                }
                this.logger.log('DMT denominators calculated', {
                    denominadorLessOne,
                    denominadorLessHalf,
                    denominador,
                    denominadorPlusHalf,
                    denominadorPlusOne,
                });
                const maxSpecificGravity = {
                    result: {
                        lessOne: 100 / (denominadorLessOne + (trial - 1) / 1.03),
                        lessHalf: 100 / (denominadorLessHalf + (trial - 0.5) / 1.03),
                        normal: 100 / (denominador + trial / 1.03),
                        plusHalf: 100 / (denominadorPlusHalf + (trial + 0.5) / 1.03),
                        plusOne: 100 / (denominadorPlusOne + (trial + 1) / 1.03),
                    },
                    method: 'DMT',
                };
                this.logger.log('DMT calculated successfully', maxSpecificGravity);
                return { maxSpecificGravity, listOfSpecificGravities };
            }
            catch (error) {
                const message = this.getErrorMessage(error);
                this.logger.error(`Error in calculateDmtData: ${message}`);
                throw new Error(`Failed to calculate max specific gravity: ${message}`);
            }
        });
    }
    calculateGmmData(body) {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                const { gmm: valuesOfGmm, temperatureOfWaterGmm, aggregates, } = body;
                if (!Array.isArray(valuesOfGmm)) {
                    throw new Error('GMM values are required and must be an array');
                }
                if (!Array.isArray(aggregates)) {
                    throw new Error('Aggregates are required and must be an array');
                }
                const materials = aggregates.map((element) => element._id);
                const listOfMaterials = yield Promise.all(materials.map((materialId) => this.specificMassRepository.findOne({
                    'generalData.material._id': materialId,
                })));
                const listOfSpecificGravities = listOfMaterials.map((material) => {
                    var _a, _b;
                    if (!((_a = material === null || material === void 0 ? void 0 : material.generalData) === null || _a === void 0 ? void 0 : _a.material)) {
                        return null;
                    }
                    const materialType = material.generalData.material.type;
                    const isAggregate = [
                        'coarseAggregate',
                        'fineAggregate',
                        'filler',
                    ].includes(materialType);
                    const results = material.results;
                    const bulkSpecifyMass = (_b = results === null || results === void 0 ? void 0 : results.data) === null || _b === void 0 ? void 0 : _b.bulk_specify_mass;
                    if (isAggregate &&
                        bulkSpecifyMass !== undefined &&
                        bulkSpecifyMass !== null) {
                        return bulkSpecifyMass;
                    }
                    return null;
                });
                const gmm = Array.from({ length: 5 }, (_, index) => {
                    return valuesOfGmm.find((item) => item.id - 1 === index) || null;
                });
                const content = gmm.map((gmmItem, index) => {
                    if (!gmmItem) {
                        this.logger.warn(`GMM item ${index + 1} is missing`);
                        return null;
                    }
                    if (gmmItem.value !== undefined && gmmItem.value !== null) {
                        return gmmItem.value;
                    }
                    const hasRequiredFields = gmmItem.massOfDrySample !== undefined &&
                        gmmItem.massOfContainer_Water_Sample !== undefined &&
                        gmmItem.massOfContainer_Water !== undefined &&
                        temperatureOfWaterGmm !== undefined;
                    if (!hasRequiredFields) {
                        this.logger.warn(`Missing required fields for GMM calculation at index ${index}`);
                        return null;
                    }
                    const massDry = parseFloat(gmmItem.massOfDrySample);
                    const massContainerWaterSample = parseFloat(gmmItem.massOfContainer_Water_Sample);
                    const massContainerWater = parseFloat(gmmItem.massOfContainer_Water);
                    const tempWater = parseFloat(temperatureOfWaterGmm);
                    if (isNaN(massDry) ||
                        isNaN(massContainerWaterSample) ||
                        isNaN(massContainerWater) ||
                        isNaN(tempWater)) {
                        this.logger.warn(`Invalid numeric values for GMM calculation at index ${index}`);
                        return null;
                    }
                    const denominator = massContainerWaterSample - massContainerWater;
                    const difference = massDry - denominator;
                    if (Math.abs(difference) < 0.0001) {
                        this.logger.warn(`Division by near-zero value in GMM calculation at index ${index}`);
                        return null;
                    }
                    const result = (massDry / difference) * tempWater;
                    if (!isFinite(result) || result <= 0) {
                        this.logger.warn(`Invalid GMM result at index ${index}: ${result}`);
                        return null;
                    }
                    return result;
                });
                const maxSpecificGravity = {
                    result: {
                        lessOne: content[0],
                        lessHalf: content[1],
                        normal: content[2],
                        plusHalf: content[3],
                        plusOne: content[4],
                    },
                    method: 'GMM',
                };
                return { maxSpecificGravity, listOfSpecificGravities };
            }
            catch (error) {
                const message = this.getErrorMessage(error);
                this.logger.error(`Error in calculateGmmData: ${message}`);
                if (error instanceof Error) {
                    this.logger.error(`Stack trace: ${error.stack}`);
                }
                throw new Error(`Failed to calculate max specific gravity GMM: ${message}`);
            }
        });
    }
    calculateRiceTest(body) {
        return __awaiter(this, void 0, void 0, function* () {
            this.logger.log('calculate rice test', { body });
            try {
                return body.map((item) => ({
                    id: item.id,
                    Teor: item.teor,
                    GMM: item.massOfDrySample /
                        (item.massOfDrySample -
                            (item.massOfContainerWaterSample -
                                item.massOfContainerWater)),
                }));
            }
            catch (error) {
                this.logger.error(`Error in calculateRiceTest: ${this.getErrorMessage(error)}`);
                throw new Error('Failed to calculate rice test.');
            }
        });
    }
    saveMistureMaximumDensityData(body, userId) {
        return __awaiter(this, void 0, void 0, function* () {
            this.logger.log('save marshall maximum mixture density data on maximum-mixture-density.marshall.service.ts', { body });
            const _a = body.maximumMixtureDensityData, { name } = _a, maximumMixtureDensityWithoutName = __rest(_a, ["name"]);
            const marshallExists = yield this.marshallRepository.findOne(name, userId);
            const marshallWithMaximumMixtureDensity = Object.assign(Object.assign({}, marshallExists.toObject()), { maximumMixtureDensityData: maximumMixtureDensityWithoutName });
            yield this.marshallModel.updateOne({ _id: marshallExists._id }, marshallWithMaximumMixtureDensity);
            if (marshallExists.generalData.step < 5) {
                yield this.marshallRepository.saveStep({ _id: marshallExists._id }, 5);
            }
            return true;
        });
    }
};
exports.MaximumMixtureDensity_Marshall_Service = MaximumMixtureDensity_Marshall_Service;
exports.MaximumMixtureDensity_Marshall_Service = MaximumMixtureDensity_Marshall_Service = MaximumMixtureDensity_Marshall_Service_1 = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, mongoose_1.InjectModel)(schemas_1.Marshall.name, database_config_1.DATABASE_CONNECTION.ASPHALT)),
    __metadata("design:paramtypes", [mongoose_2.Model,
        repository_1.MarshallRepository,
        repository_2.SpecifyMassRepository])
], MaximumMixtureDensity_Marshall_Service);
//# sourceMappingURL=maximumMixtureDensity.service.js.map