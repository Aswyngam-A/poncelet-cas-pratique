import {
  Controller,
  Get,
  HttpCode,
  Param,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiQuery,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { AuthGuard, Entite } from '../auth/auth.guard.js';
import { CalculsService } from '../calculs/calculs.service.js';
import { CiblesService } from './cibles.service.js';
import { EnrichissementService } from './enrichissement.service.js';

@ApiTags('cibles')
@ApiBearerAuth()
@ApiUnauthorizedResponse({ description: 'Jeton manquant ou invalide' })
@Controller('cibles')
@UseGuards(AuthGuard)
export class CiblesController {
  constructor(
    private readonly ciblesService: CiblesService,
    private readonly calculsService: CalculsService,
    private readonly enrichissementService: EnrichissementService,
  ) {}

  @Get()
  @ApiOperation({
    summary: "Lister les cibles de l'entité de l'utilisateur",
    description:
      'Dernier calcul stocké de chaque cible : score, complétude, fourchette (scoreMin à scoreMax), fiabilité et texte. Trié par score décroissant puis complétude décroissante, score null en dernier.',
  })
  @ApiOkResponse({ description: 'Liste triée' })
  lister(@Entite() entite: string) {
    return this.ciblesService.lister(entite);
  }

  @Get(':siren')
  @ApiOperation({
    summary: 'Détail d’une cible',
    description:
      'Chaque critère avec son statut (correspond, ne_correspond_pas, inconnu, indisponible), sa valeur, son origine (csv ou registre) et la date.',
  })
  @ApiOkResponse({ description: 'Cible, dernier résultat et détail des critères' })
  @ApiForbiddenResponse({ description: "Cible d'une autre entité" })
  @ApiNotFoundResponse({ description: 'Cible inconnue' })
  detailler(@Param('siren') siren: string, @Entite() entite: string) {
    return this.ciblesService.detailler(siren, entite);
  }

  @Post(':siren/recalculer')
  @ApiOperation({
    summary: 'Recalculer et stocker un nouveau calcul',
    description: 'Utilise les poids et seuils actuels.',
  })
  @ApiForbiddenResponse({ description: "Cible d'une autre entité" })
  @ApiNotFoundResponse({ description: 'Cible inconnue' })
  async recalculer(@Param('siren') siren: string, @Entite() entite: string) {
    await this.ciblesService.trouverPourEntite(siren, entite);
    return this.calculsService.calculer(siren);
  }

  @Post(':siren/enrichir')
  @HttpCode(200)
  @ApiOperation({
    summary: 'Enrichir depuis le registre',
    description:
      'Complète seulement les valeurs vides (effectif, résultat net) et stocke un nouveau calcul. Si le registre est en panne, la réponse reste 200 et les critères concernés sont « indisponible ».',
  })
  @ApiQuery({
    name: 'panne',
    required: false,
    description: 'true : simule une panne du registre',
  })
  @ApiForbiddenResponse({ description: "Cible d'une autre entité" })
  @ApiNotFoundResponse({ description: 'Cible inconnue' })
  enrichir(
    @Param('siren') siren: string,
    @Entite() entite: string,
    @Query('panne') panne?: string,
  ) {
    return this.enrichissementService.enrichir(siren, entite, panne === 'true');
  }
}
