import { Injectable, Logger } from '@nestjs/common';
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

@Injectable()
export class MarshallService {
  private readonly logger = new Logger(MarshallService.name);

  constructor(
    private readonly marshallRepository: MarshallRepository,
    private readonly generalDataService: GeneralData_Marshall_Service,
    private readonly materialSelectionService: MaterialSelection_Marshall_Service,
    private readonly granulometryCompositionService: GranulometryComposition_Marshall_Service,
    private readonly setBinderTrialService: SetBinderTrial_Marshall_Service,
    private readonly maximumMixtureDensityService: MaximumMixtureDensity_Marshall_Service,
    private readonly volumetricParametersService: VolumetricParameters_Marshall_Service,
    private readonly optimumBinderService: OptimumBinderContent_Marshall_Service,
    private readonly confirmCompressionService: ConfirmCompression_Marshall_Service,
  ) {}

  // Tratamento padronizado de erros
  private handleError(
    error: any,
    context: string,
    fallback: Record<string, any> = {},
  ) {
    this.logger.error(`${context} > [error]: ${error}`);

    const { status, name, message } = error || {};

    return {
      ...fallback,
      success: false,
      error: { status, name, message },
    };
  }

  // Faixas granulométricas DNIT para os cálculos
  private getDnitBandValues(dnitBands: string) {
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

  // Busca todas as dosagens do usuário
  async getAllDosages(userId: string): Promise<Marshall[]> {
    try {
      const dosages = await this.marshallRepository.find();

      return dosages.filter(
        (dosage) =>
          dosage.generalData &&
          dosage.generalData.userId === userId,
      );
    } catch (error) {
      this.logger.error(`error on get all dosages > [error]: ${error}`);
      throw error;
    }
  }

  // Verifica os dados iniciais da dosagem
  async verifyInitMarshall(body: MarshallInitDto, userId: string) {
    try {
      return await this.generalDataService.verifyInitMarshall(body, userId);
    } catch (error) {
      return this.handleError(error, 'error on verify init');
    }
  }

  // Busca os materiais do usuário
  async getUserMaterials(userId: string) {
    try {
      const materials = await this.materialSelectionService.getMaterials(userId);

      this.logger.log('materials returned > [materials]');

      return { materials, success: true };
    } catch (error) {
      return this.handleError(
        error,
        'error on getting all materials by user id',
        { materials: [] },
      );
    }
  }

  // Busca uma dosagem pelo ID
  async getDosageById(dosageId: string) {
    try {
      const dosage = await this.generalDataService.getDosageById(dosageId);

      this.logger.log('dosage returned > [dosage]');

      return { dosage, success: true };
    } catch (error) {
      return this.handleError(
        error,
        'error on getting dosage by id',
        { materials: [] },
      );
    }
  }

  // Salva a seleção de materiais
  async saveMaterialSelectionStep(body: any, userId: string) {
    try {
      const success = await this.materialSelectionService.saveMaterials(
        body,
        userId,
      );

      return { success };
    } catch (error) {
      return this.handleError(
        error,
        'error on save materials data marshall step',
      );
    }
  }

  // Calcula os dados da etapa 3
  async calculateStep3Data(body: any) {
    return this.calculateGranulometry(body);
  }

  // Busca os dados iniciais da etapa 3
  async getStep3Data(body: MarshallStep3Dto) {
    try {
      const { dnitBand, aggregates } = body;

      const { higherBand, lowerBand } = this.getDnitBandValues(dnitBand);

      const table_data =
        await this.granulometryCompositionService.getGranulometryData(
          aggregates,
        );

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
    } catch (error) {
      return this.handleError(
        error,
        'error on getting the step 3 data',
        { data: null },
      );
    }
  }

  // Calcula a granulometria
  async calculateGranulometry(body: any) {
    try {
      const { dnitBands } = body;

      const granulometry =
        await this.granulometryCompositionService.calculateGranulometry(body);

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
    } catch (error) {
      return this.handleError(
        error,
        'error on getting the step 3 data',
        { data: null },
      );
    }
  }

  // Salva os dados da etapa 3
  async saveStep3Data(body: any, userId: string) {
    try {
      const success =
        await this.granulometryCompositionService.saveStep3Data(body, userId);

      return { success };
    } catch (error) {
      return this.handleError(
        error,
        'error on save materials data abcp step',
      );
    }
  }

  // Calcula os dados da etapa 4
  async calculateStep4Data(body: any) {
    try {
      const binderTrial =
        await this.setBinderTrialService.calculateInitlaBinderTrial(body);

      const data = {
        percentsOfDosage: binderTrial.result.percentsOfDosage,
        bandsOfTemperatures: binderTrial.result.bandsOfTemperatures,
        newPercentOfDosage: binderTrial.result.newPercentOfDosage,
      };

      return { data, success: true };
    } catch (error) {
      return this.handleError(
        error,
        'error on getting the step 4 data',
        { data: null },
      );
    }
  }

  // Salva os dados da etapa 4
  async saveStep4Data(body: any, userId: string) {
    try {
      const success = await this.setBinderTrialService.saveStep4Data(
        body,
        userId,
      );

      return { success };
    } catch (error) {
      return this.handleError(
        error,
        'error on save step data of marshall dosage',
      );
    }
  }

  // Busca os índices de massas específicas ausentes
  async getIndexesOfMissesSpecificGravity(aggregates: any) {
    try {
      const data =
        await this.maximumMixtureDensityService.getIndexesOfMissesSpecificGravity(
          aggregates,
        );

      return { data, success: true };
    } catch (error) {
      return this.handleError(
        error,
        'error on getting indexes of missing specific gravity',
      );
    }
  }

  // Calcula a massa específica máxima teórica (DMT)
  async calculateDmtData(body: any) {
    try {
      const dmt =
        await this.maximumMixtureDensityService.calculateDmtData(body);

      const data = {
        maxSpecificGravity: dmt.maxSpecificGravity.result,
        method: dmt.maxSpecificGravity.method,
        listOfSpecificGravities: dmt.listOfSpecificGravities,
      };

      return { data, success: true };
    } catch (error) {
      return this.handleError(
        error,
        'error on getting the step 5 dmt data',
        { data: null },
      );
    }
  }

  // Calcula a massa específica máxima medida (GMM)
  async calculateGmmData(body: any) {
    try {
      const gmm =
        await this.maximumMixtureDensityService.calculateGmmData(body);

      const data = {
        maxSpecificGravity: gmm.maxSpecificGravity.result,
        method: gmm.maxSpecificGravity.method,
        listOfSpecificGravities: gmm.listOfSpecificGravities,
      };

      return { data, success: true };
    } catch (error) {
      return this.handleError(
        error,
        'error on getting the step 5 gmm data',
        { data: null },
      );
    }
  }

  // Calcula os dados do ensaio Rice
  async calculateRiceTest(body: any) {
    try {
      const riceTest =
        await this.maximumMixtureDensityService.calculateRiceTest(body);

      const data = {
        maxSpecificGravity: riceTest,
        method: 'GMM',
      };

      return { data, success: true };
    } catch (error) {
      return this.handleError(
        error,
        'error on getting the step 5 rice test data',
        { data: null },
      );
    }
  }

  // Salva os dados da massa específica máxima
  async saveMistureMaximumDensityData(body: any, userId: string) {
    try {
      const success =
        await this.maximumMixtureDensityService.saveMistureMaximumDensityData(
          body,
          userId,
        );

      return { success };
    } catch (error) {
      return this.handleError(
        error,
        'error on save step data of marshall dosage',
      );
    }
  }

  // Define os parâmetros volumétricos
  async setVolumetricParameters(body: any) {
    try {
      const volumetricParameters =
        await this.volumetricParametersService.setVolumetricParameters(body);

      const data = { volumetricParameters };

      return { data, success: true };
    } catch (error) {
      return this.handleError(
        error,
        'error on setting step 6 volumetric parameters data',
        { data: null },
      );
    }
  }

  // Salva os parâmetros volumétricos
  async saveVolumetricParametersData(body: any, userId: string) {
    try {
      const success =
        await this.volumetricParametersService.saveVolumetricParametersData(
          body,
          userId,
        );

      return { success };
    } catch (error) {
      return this.handleError(
        error,
        'error on save step 6 data of marshall dosage',
      );
    }
  }

  // Define o teor ótimo de ligante
  async setOptimumBinderContentData(body: any) {
    try {
      const optimumBinder =
        await this.optimumBinderService.setOptimumBinderContentData(body);

      const data = { optimumBinder };

      return { data, success: true };
    } catch (error) {
      return this.handleError(
        error,
        'error on setting step 7 optimum binder data',
        { data: null },
      );
    }
  }

  // Gera o gráfico de dosagem do teor ótimo de ligante
  async setOptimumBinderContentDosageGraph(body: any) {
    try {
      const { dnitBand, volumetricParameters, trial, percentsOfDosage } = body;

      const optimumBinderDosageGraph =
        await this.optimumBinderService.plotDosageGraph(
          dnitBand,
          volumetricParameters,
          trial,
          percentsOfDosage,
        );

      const data = { optimumBinderDosageGraph };

      return { data, success: true };
    } catch (error) {
      return this.handleError(
        error,
        'error on setting step 7 optimum binder dosage graph data',
        { data: null },
      );
    }
  }

  // Busca os parâmetros esperados do teor ótimo
  async getOptimumBinderExpectedParameters(body: any) {
    try {
      const expectedParameters =
        await this.optimumBinderService.getExpectedParameters(body);

      const data = { expectedParameters };

      return { data, success: true };
    } catch (error) {
      return this.handleError(
        error,
        'error on getting step 7 expected parameters',
        { data: null },
      );
    }
  }

  // Salva os dados da etapa 7
  async saveStep7Data(body: any, userId: string) {
    try {
      const success = await this.optimumBinderService.saveStep7Data(
        body,
        userId,
      );

      return { success };
    } catch (error) {
      return this.handleError(
        error,
        'error on save step 7 data of marshall dosage',
      );
    }
  }

  // Confirma a massa específica
  async confirmSpecificGravity(body: any) {
    try {
      const confirmedSpecificGravity =
        await this.confirmCompressionService.confirmSpecificGravity(body);

      const data = { confirmedSpecificGravity };

      return { data, success: true };
    } catch (error) {
      return this.handleError(
        error,
        'error on confirming step 8 specific gravity',
        { data: null },
      );
    }
  }

  // Confirma os parâmetros volumétricos
  async confirmVolumetricParameters(body: any) {
    try {
      const confirmedVolumetricParameters =
        await this.volumetricParametersService.confirmVolumetricParameters(
          body,
        );

      const data = { confirmedVolumetricParameters };

      return { data, success: true };
    } catch (error) {
      return this.handleError(
        error,
        'error on confirming step 8 volumetric parameters',
        { data: null },
      );
    }
  }

  // Salva os dados da etapa 8
  async saveStep8Data(body: any, userId: string) {
    try {
      const success = await this.confirmCompressionService.saveStep8Data(
        body,
        userId,
      );

      return { success };
    } catch (error) {
      return this.handleError(
        error,
        'error on save step 8 data of marshall dosage',
      );
    }
  }

  // Salva a dosagem Marshall
  async saveMarshallDosage(body: any, userId: string) {
    try {
      const success = await this.generalDataService.saveMarshallDosage(
        body,
        userId,
      );

      return { success };
    } catch (error) {
      return this.handleError(
        error,
        'error on save marshall dosage',
      );
    }
  }

  // Exclui uma dosagem Marshall
  async deleteMarshallDosage(id: string) {
    try {
      const success =
        await this.generalDataService.deleteMarshallDosage(id);

      return { success };
    } catch (error) {
      return this.handleError(
        error,
        'error on delete marshall dosage',
      );
    }
  }
}