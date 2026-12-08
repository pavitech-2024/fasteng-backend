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
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
var MarshallService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.MarshallService = void 0;
const common_1 = require("@nestjs/common");
const repository_1 = require("../repository");
const general_data_marshall_service_1 = require("./general-data.marshall.service");
const material_selection_marshall_service_1 = require("./material-selection.marshall.service");
const granulometry_composition_marshall_service_1 = require("./granulometry-composition.marshall.service");
const initial_binder_trial_service_1 = require("./initial-binder-trial.service");
const maximumMixtureDensity_service_1 = require("./maximumMixtureDensity.service");
const volumetric_parameters_service_1 = require("./volumetric-parameters.service");
const optimum_binder_marshall_service_1 = require("./optimum-binder.marshall.service");
const confirm_compression_marshall_service_1 = require("./confirm-compression.marshall.service");
let MarshallService = MarshallService_1 = class MarshallService {
    constructor(marshallRepository, generalDataService, materialSelectionService, granulometryCompositionService, setBinderTrialService, maximumMixtureDensityService, volumetricParametersService, optimumBinderService, confirmCompressionService) {
        this.marshallRepository = marshallRepository;
        this.generalDataService = generalDataService;
        this.materialSelectionService = materialSelectionService;
        this.granulometryCompositionService = granulometryCompositionService;
        this.setBinderTrialService = setBinderTrialService;
        this.maximumMixtureDensityService = maximumMixtureDensityService;
        this.volumetricParametersService = volumetricParametersService;
        this.optimumBinderService = optimumBinderService;
        this.confirmCompressionService = confirmCompressionService;
        this.logger = new common_1.Logger(MarshallService_1.name);
    }
    handleError(error, context, fallback = {}) {
        this.logger.error(`${context} > [error]: ${error}`);
        const { status, name, message } = error || {};
        return Object.assign(Object.assign({}, fallback), { success: false, error: { status, name, message } });
    }
    getDnitBandValues(dnitBands) {
        const bands = {
            A: {
                higherBand: [null, null, 100, 100, null, 100, 90, null, 65, null, 50, null, 40, null, null, 30, null, 20, null, 8],
                lowerBand: [null, null, 100, 95, null, 75, 60, null, 35, null, 25, null, 20, null, null, 10, null, 5, null, 1],
            },
            B: {
                higherBand: [null, null, null, 100, null, 100, 100, null, 80, null, 60, null, 45, null, null, 32, null, 20, null, 8],
                lowerBand: [null, null, null, 100, null, 95, 80, null, 45, null, 28, null, 20, null, null, 10, null, 8, null, 3],
            },
            C: {
                higherBand: [null, null, null, null, null, null, null, 100, 90, null, 72, null, 50, null, null, 26, null, 16, null, 10],
                lowerBand: [null, null, null, null, null, null, null, 80, 70, null, 44, null, 22, null, null, 8, null, 4, null, 2],
            },
        };
        return bands[dnitBands] || {
            higherBand: undefined,
            lowerBand: undefined,
        };
    }
    getAllDosages(userId) {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                const dosages = yield this.marshallRepository.find();
                return dosages.filter((dosage) => dosage.generalData &&
                    dosage.generalData.userId === userId);
            }
            catch (error) {
                this.logger.error(`error on get all dosages > [error]: ${error}`);
                throw error;
            }
        });
    }
    verifyInitMarshall(body, userId) {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                return yield this.generalDataService.verifyInitMarshall(body, userId);
            }
            catch (error) {
                return this.handleError(error, 'error on verify init');
            }
        });
    }
    getUserMaterials(userId) {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                const materials = yield this.materialSelectionService.getMaterials(userId);
                this.logger.log('materials returned > [materials]');
                return { materials, success: true };
            }
            catch (error) {
                return this.handleError(error, 'error on getting all materials by user id', { materials: [] });
            }
        });
    }
    getDosageById(dosageId) {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                const dosage = yield this.generalDataService.getDosageById(dosageId);
                this.logger.log('dosage returned > [dosage]');
                return { dosage, success: true };
            }
            catch (error) {
                return this.handleError(error, 'error on getting dosage by id', { materials: [] });
            }
        });
    }
    saveMaterialSelectionStep(body, userId) {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                const success = yield this.materialSelectionService.saveMaterials(body, userId);
                return { success };
            }
            catch (error) {
                return this.handleError(error, 'error on save materials data marshall step');
            }
        });
    }
    calculateStep3Data(body) {
        return __awaiter(this, void 0, void 0, function* () {
            return this.calculateGranulometry(body);
        });
    }
    getStep3Data(body) {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                const { dnitBand, aggregates } = body;
                const { higherBand, lowerBand } = this.getDnitBandValues(dnitBand);
                const table_data = yield this.granulometryCompositionService.getGranulometryData(aggregates);
                const data = {
                    dnitBands: {
                        higher: higherBand,
                        lower: lowerBand,
                    },
                    table_data,
                    project: [],
                    graphData: [],
                };
                return { data, success: true };
            }
            catch (error) {
                return this.handleError(error, 'error on getting the step 3 data', { data: null });
            }
        });
    }
    calculateGranulometry(body) {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                const { dnitBands } = body;
                const granulometry = yield this.granulometryCompositionService.calculateGranulometry(body);
                const bands = this.getDnitBandValues(dnitBands);
                const data = {
                    percentsOfMaterials: granulometry.percentsOfMaterials,
                    sumOfPercents: granulometry.sumOfPercents,
                    pointsOfCurve: granulometry.pointsOfCurve,
                    table_data: granulometry.table_data,
                    projections: granulometry.projections,
                    bands,
                };
                return { data, success: true };
            }
            catch (error) {
                return this.handleError(error, 'error on getting the step 3 data', { data: null });
            }
        });
    }
    saveStep3Data(body, userId) {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                const success = yield this.granulometryCompositionService.saveStep3Data(body, userId);
                return { success };
            }
            catch (error) {
                return this.handleError(error, 'error on save materials data abcp step');
            }
        });
    }
    calculateStep4Data(body) {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                const binderTrial = yield this.setBinderTrialService.calculateInitlaBinderTrial(body);
                const data = {
                    percentsOfDosage: binderTrial.result.percentsOfDosage,
                    bandsOfTemperatures: binderTrial.result.bandsOfTemperatures,
                    newPercentOfDosage: binderTrial.result.newPercentOfDosage,
                };
                return { data, success: true };
            }
            catch (error) {
                return this.handleError(error, 'error on getting the step 4 data', { data: null });
            }
        });
    }
    saveStep4Data(body, userId) {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                const success = yield this.setBinderTrialService.saveStep4Data(body, userId);
                return { success };
            }
            catch (error) {
                return this.handleError(error, 'error on save step data of marshall dosage');
            }
        });
    }
    getIndexesOfMissesSpecificGravity(aggregates) {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                const data = yield this.maximumMixtureDensityService.getIndexesOfMissesSpecificGravity(aggregates);
                return { data, success: true };
            }
            catch (error) {
                return this.handleError(error, 'error on getting indexes of missing specific gravity');
            }
        });
    }
    calculateDmtData(body) {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                const dmt = yield this.maximumMixtureDensityService.calculateDmtData(body);
                const data = {
                    maxSpecificGravity: dmt.maxSpecificGravity.result,
                    method: dmt.maxSpecificGravity.method,
                    listOfSpecificGravities: dmt.listOfSpecificGravities,
                };
                return { data, success: true };
            }
            catch (error) {
                return this.handleError(error, 'error on getting the step 5 dmt data', { data: null });
            }
        });
    }
    calculateGmmData(body) {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                const gmm = yield this.maximumMixtureDensityService.calculateGmmData(body);
                const data = {
                    maxSpecificGravity: gmm.maxSpecificGravity.result,
                    method: gmm.maxSpecificGravity.method,
                    listOfSpecificGravities: gmm.listOfSpecificGravities,
                };
                return { data, success: true };
            }
            catch (error) {
                return this.handleError(error, 'error on getting the step 5 gmm data', { data: null });
            }
        });
    }
    calculateRiceTest(body) {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                const riceTest = yield this.maximumMixtureDensityService.calculateRiceTest(body);
                const data = {
                    maxSpecificGravity: riceTest,
                    method: 'GMM',
                };
                return { data, success: true };
            }
            catch (error) {
                return this.handleError(error, 'error on getting the step 5 rice test data', { data: null });
            }
        });
    }
    saveMistureMaximumDensityData(body, userId) {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                const success = yield this.maximumMixtureDensityService.saveMistureMaximumDensityData(body, userId);
                return { success };
            }
            catch (error) {
                return this.handleError(error, 'error on save step data of marshall dosage');
            }
        });
    }
    setVolumetricParameters(body) {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                const volumetricParameters = yield this.volumetricParametersService.setVolumetricParameters(body);
                const data = { volumetricParameters };
                return { data, success: true };
            }
            catch (error) {
                return this.handleError(error, 'error on setting step 6 volumetric parameters data', { data: null });
            }
        });
    }
    saveVolumetricParametersData(body, userId) {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                const success = yield this.volumetricParametersService.saveVolumetricParametersData(body, userId);
                return { success };
            }
            catch (error) {
                return this.handleError(error, 'error on save step 6 data of marshall dosage');
            }
        });
    }
    setOptimumBinderContentData(body) {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                const optimumBinder = yield this.optimumBinderService.setOptimumBinderContentData(body);
                const data = { optimumBinder };
                return { data, success: true };
            }
            catch (error) {
                return this.handleError(error, 'error on setting step 7 optimum binder data', { data: null });
            }
        });
    }
    setOptimumBinderContentDosageGraph(body) {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                const { dnitBand, volumetricParameters, trial, percentsOfDosage } = body;
                const optimumBinderDosageGraph = yield this.optimumBinderService.plotDosageGraph(dnitBand, volumetricParameters, trial, percentsOfDosage);
                const data = { optimumBinderDosageGraph };
                return { data, success: true };
            }
            catch (error) {
                return this.handleError(error, 'error on setting step 7 optimum binder dosage graph data', { data: null });
            }
        });
    }
    getOptimumBinderExpectedParameters(body) {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                const expectedParameters = yield this.optimumBinderService.getExpectedParameters(body);
                const data = { expectedParameters };
                return { data, success: true };
            }
            catch (error) {
                return this.handleError(error, 'error on getting step 7 expected parameters', { data: null });
            }
        });
    }
    saveStep7Data(body, userId) {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                const success = yield this.optimumBinderService.saveStep7Data(body, userId);
                return { success };
            }
            catch (error) {
                return this.handleError(error, 'error on save step 7 data of marshall dosage');
            }
        });
    }
    confirmSpecificGravity(body) {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                const confirmedSpecificGravity = yield this.confirmCompressionService.confirmSpecificGravity(body);
                const data = { confirmedSpecificGravity };
                return { data, success: true };
            }
            catch (error) {
                return this.handleError(error, 'error on confirming step 8 specific gravity', { data: null });
            }
        });
    }
    confirmVolumetricParameters(body) {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                const confirmedVolumetricParameters = yield this.volumetricParametersService.confirmVolumetricParameters(body);
                const data = { confirmedVolumetricParameters };
                return { data, success: true };
            }
            catch (error) {
                return this.handleError(error, 'error on confirming step 8 volumetric parameters', { data: null });
            }
        });
    }
    saveStep8Data(body, userId) {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                const success = yield this.confirmCompressionService.saveStep8Data(body, userId);
                return { success };
            }
            catch (error) {
                return this.handleError(error, 'error on save step 8 data of marshall dosage');
            }
        });
    }
    saveMarshallDosage(body, userId) {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                const success = yield this.generalDataService.saveMarshallDosage(body, userId);
                return { success };
            }
            catch (error) {
                return this.handleError(error, 'error on save marshall dosage');
            }
        });
    }
    deleteMarshallDosage(id) {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                const success = yield this.generalDataService.deleteMarshallDosage(id);
                return { success };
            }
            catch (error) {
                return this.handleError(error, 'error on delete marshall dosage');
            }
        });
    }
};
exports.MarshallService = MarshallService;
exports.MarshallService = MarshallService = MarshallService_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [repository_1.MarshallRepository,
        general_data_marshall_service_1.GeneralData_Marshall_Service,
        material_selection_marshall_service_1.MaterialSelection_Marshall_Service,
        granulometry_composition_marshall_service_1.GranulometryComposition_Marshall_Service,
        initial_binder_trial_service_1.SetBinderTrial_Marshall_Service,
        maximumMixtureDensity_service_1.MaximumMixtureDensity_Marshall_Service,
        volumetric_parameters_service_1.VolumetricParameters_Marshall_Service,
        optimum_binder_marshall_service_1.OptimumBinderContent_Marshall_Service,
        confirm_compression_marshall_service_1.ConfirmCompression_Marshall_Service])
], MarshallService);
//# sourceMappingURL=marshall.service.js.map