import { Controller, Get, Param, ParseIntPipe, UseGuards } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { AuthGuard, Entite } from '../auth/auth.guard.js';
import { CiblesService } from '../cibles/cibles.service.js';
import { CalculsService } from './calculs.service.js';

@ApiTags('calculs')
@ApiBearerAuth()
@Controller('calculs')
@UseGuards(AuthGuard)
export class CalculsController {
  constructor(
    private readonly calculsService: CalculsService,
    private readonly ciblesService: CiblesService,
  ) {}

  @Get(':id/rejouer')
  @ApiOperation({
    summary: 'Rejouer un calcul stocké',
    description:
      'Relance la fonction de notation sur les entrées et les paramètres enregistrés avec le calcul : le résultat est identique à celui de départ, même si les poids ont changé depuis.',
  })
  @ApiOkResponse({ description: 'Résultat du calcul rejoué' })
  @ApiForbiddenResponse({ description: "Calcul d'une cible d'une autre entité" })
  @ApiNotFoundResponse({ description: 'Calcul inconnu' })
  async rejouer(@Param('id', ParseIntPipe) id: number, @Entite() entite: string) {
    const calcul = await this.calculsService.trouver(id);
    await this.ciblesService.trouverPourEntite(calcul.siren, entite);
    return this.calculsService.rejouer(id);
  }
}
