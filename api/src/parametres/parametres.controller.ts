import {
  Body,
  Controller,
  Param,
  Patch,
  UseGuards,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiBadRequestResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';
import { AuthGuard } from '../auth/auth.guard.js';
import { ModifierParametreDto } from './modifier-parametre.dto.js';
import { ParametresService } from './parametres.service.js';

@ApiTags('parametres')
@ApiBearerAuth()
@Controller('parametres')
@UseGuards(AuthGuard)
@UsePipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true }))
export class ParametresController {
  constructor(private readonly parametresService: ParametresService) {}

  @Patch(':critere')
  @ApiOperation({
    summary: 'Modifier un poids ou un seuil',
    description:
      'Critères : chiffre_affaires, effectif, naf, region, resultat_net. Seuils de fiabilité : fiabilite_elevee et fiabilite_moyenne (champ min). Les calculs déjà stockés ne changent pas.',
  })
  @ApiParam({ name: 'critere', example: 'region' })
  @ApiOkResponse({ description: 'Tous les paramètres après modification' })
  @ApiNotFoundResponse({ description: 'Paramètre inconnu' })
  @ApiBadRequestResponse({ description: 'Corps vide ou valeur invalide' })
  modifier(
    @Param('critere') critere: string,
    @Body() modification: ModifierParametreDto,
  ) {
    return this.parametresService.modifier(critere, modification);
  }
}
