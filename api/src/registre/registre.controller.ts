import {
  Controller,
  Get,
  NotFoundException,
  Param,
  Query,
  ServiceUnavailableException,
} from '@nestjs/common';
import { donneesRegistre, type DonneesRegistre } from './donnees-registre.js';

@Controller('registre')
export class RegistreController {
  @Get(':siren')
  chercher(
    @Param('siren') siren: string,
    @Query('panne') panne?: string,
  ): DonneesRegistre {
    const tauxDePanne = Number(process.env.REGISTRE_TAUX_PANNE ?? 0);
    if (panne === 'true' || Math.random() < tauxDePanne) {
      throw new ServiceUnavailableException('Registre en panne');
    }
    const donnees = donneesRegistre[siren];
    if (!donnees) throw new NotFoundException('Entreprise inconnue du registre');
    return donnees;
  }
}
