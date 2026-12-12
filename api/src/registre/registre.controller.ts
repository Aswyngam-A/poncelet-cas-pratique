import {
  Controller,
  Get,
  NotFoundException,
  Param,
  Query,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { donneesRegistre, type DonneesRegistre } from './donnees-registre.js';

@ApiTags('registre')
@Controller('registre')
export class RegistreController {
  @Get(':siren')
  @ApiOperation({
    summary: 'Registre fictif : effectif et résultat net',
    description:
      'Répond 503 avec ?panne=true ou au hasard selon REGISTRE_TAUX_PANNE ; 404 si le SIREN est inconnu.',
  })
  @ApiQuery({ name: 'panne', required: false })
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
