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
var SetBinderTrial_Marshall_Service_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.SetBinderTrial_Marshall_Service = void 0;
const common_1 = require("@nestjs/common");
const mongoose_1 = require("@nestjs/mongoose");
const mongoose_2 = require("mongoose");
const database_config_1 = require("../../../../../infra/mongoose/database.config");
const repository_1 = require("../../../essays/viscosityRotational/repository");
const repository_2 = require("../repository");
const schemas_1 = require("../schemas");
let SetBinderTrial_Marshall_Service = SetBinderTrial_Marshall_Service_1 = class SetBinderTrial_Marshall_Service {
    constructor(marshallModel, viscosityRepository, marshallRepository) {
        this.marshallModel = marshallModel;
        this.viscosityRepository = viscosityRepository;
        this.marshallRepository = marshallRepository;
        this.logger = new common_1.Logger(SetBinderTrial_Marshall_Service_1.name);
    }
    calculateInitlaBinderTrial(body) {
        return __awaiter(this, void 0, void 0, function* () {
            this.logger.log('calculate marshall set initial binder trial > [body]', { body });
            const { trial, percentsOfDosages, binder } = body;
            const newPercent = 100 - trial;
            const modifiedPercentsOfDosages = Object.entries(percentsOfDosages[0]).map(([key, value]) => ({
                _id: key.split('_')[1],
                value: Number(value),
            }));
            const trials = [
                { trial: 'oneLess', variation: 1 },
                { trial: 'halfLess', variation: 0.5 },
                { trial: 'normal', variation: 0 },
                { trial: 'halfPlus', variation: -0.5 },
                { trial: 'onePlus', variation: -1 },
            ];
            const percentsOfDosage = modifiedPercentsOfDosages.map((dosage) => {
                const values = trials.map(({ trial: trialName, variation }) => ({
                    material: dosage._id,
                    value: ((newPercent - variation) * dosage.value) / 100,
                    trial: trialName,
                }));
                return values;
            });
            const newPercentOfDosage = modifiedPercentsOfDosages.map((dosage) => {
                return trials
                    .slice()
                    .reverse()
                    .map(({ variation }) => ((newPercent - variation) * dosage.value) / 100);
            });
            const percentOfDosageToReturn = [...percentsOfDosage];
            percentOfDosageToReturn.push([
                { trial: 'oneLess', value: trial - 1 },
                { trial: 'halfLess', value: trial - 0.5 },
                { trial: 'normal', value: trial },
                { trial: 'halfPlus', value: trial + 0.5 },
                { trial: 'onePlus', value: trial + 1 },
            ]);
            const bandsOfTemperatures = yield this.getBandsOfTemperatures(binder);
            return {
                result: {
                    bandsOfTemperatures,
                    percentsOfDosage: percentOfDosageToReturn,
                    newPercentOfDosage,
                },
            };
        });
    }
    getBandsOfTemperatures(binder) {
        return __awaiter(this, void 0, void 0, function* () {
            const binderId = typeof binder === 'string' ? binder : binder._id;
            const resultRotational = yield this.viscosityRepository.findOne({
                'generalData.material._id': binderId,
            });
            if (!resultRotational) {
                throw new common_1.NotFoundException('O ligante selecionado não passou por nenhum ensaio de viscosidade ainda.');
            }
            const { machiningTemperatureRange, compressionTemperatureRange, } = resultRotational.results.data;
            const calculateAverage = (higher, lower) => ({
                higher,
                average: (higher + lower) / 2,
                lower,
            });
            const machiningRange = calculateAverage(machiningTemperatureRange.higher, machiningTemperatureRange.lower);
            const compressionRange = calculateAverage(compressionTemperatureRange.higher, compressionTemperatureRange.lower);
            const higherAggregateTemperature = Math.min(machiningTemperatureRange.higher + 15, 177);
            const lowerAggregateTemperature = Math.min(machiningTemperatureRange.lower + 15, 177);
            const aggregateRange = calculateAverage(higherAggregateTemperature, lowerAggregateTemperature);
            return {
                machiningTemperatureRange: machiningRange,
                compressionTemperatureRange: compressionRange,
                aggregateTemperatureRange: aggregateRange,
            };
        });
    }
    saveStep4Data(body, userId) {
        return __awaiter(this, void 0, void 0, function* () {
            this.logger.log('save marshall binder trial step > [body]', { body });
            const _a = body.binderTrialData, { name } = _a, binderTrialWithoutName = __rest(_a, ["name"]);
            const marshallExists = yield this.marshallRepository.findOne(name, userId);
            const marshallWithBinderTrial = Object.assign(Object.assign({}, marshallExists._doc), { binderTrialData: binderTrialWithoutName });
            yield this.marshallModel.updateOne({ _id: marshallExists._doc._id }, marshallWithBinderTrial);
            if (marshallExists._doc.generalData.step < 4) {
                yield this.marshallRepository.saveStep(marshallExists, 4);
            }
            return true;
        });
    }
};
exports.SetBinderTrial_Marshall_Service = SetBinderTrial_Marshall_Service;
exports.SetBinderTrial_Marshall_Service = SetBinderTrial_Marshall_Service = SetBinderTrial_Marshall_Service_1 = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, mongoose_1.InjectModel)(schemas_1.Marshall.name, database_config_1.DATABASE_CONNECTION.ASPHALT)),
    __metadata("design:paramtypes", [mongoose_2.Model,
        repository_1.ViscosityRotationalRepository,
        repository_2.MarshallRepository])
], SetBinderTrial_Marshall_Service);
//# sourceMappingURL=initial-binder-trial.service.js.map