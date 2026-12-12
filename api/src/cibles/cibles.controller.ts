import { Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { AuthGuard, Entite } from '../auth/auth.guard.js';
import { CalculsService } from '../calculs/calculs.service.js';
import { CiblesService } from './cibles.service.js';

@Controller('cibles')
@UseGuards(AuthGuard)
export class CiblesController {
  constructor(
    private readonly ciblesService: CiblesService,
    private readonly calculsService: CalculsService,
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
}
