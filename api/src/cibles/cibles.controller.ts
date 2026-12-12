import {
  Controller,
  Get,
  HttpCode,
  Param,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard, Entite } from '../auth/auth.guard.js';
import { CalculsService } from '../calculs/calculs.service.js';
import { CiblesService } from './cibles.service.js';
import { EnrichissementService } from './enrichissement.service.js';

@Controller('cibles')
@UseGuards(AuthGuard)
export class CiblesController {
  constructor(
    private readonly ciblesService: CiblesService,
    private readonly calculsService: CalculsService,
    private readonly enrichissementService: EnrichissementService,
  ) {}

  @Get(':siren')
  lire(@Param('siren') siren: string, @Entite() entite: string) {
    return this.ciblesService.trouverPourEntite(siren, entite);
  }

  @Post(':siren/recalculer')
  async recalculer(@Param('siren') siren: string, @Entite() entite: string) {
    await this.ciblesService.trouverPourEntite(siren, entite);
    return this.calculsService.calculer(siren);
  }

  @Post(':siren/enrichir')
  @HttpCode(200)
  enrichir(
    @Param('siren') siren: string,
    @Entite() entite: string,
    @Query('panne') panne?: string,
  ) {
    return this.enrichissementService.enrichir(siren, entite, panne === 'true');
  }
}
