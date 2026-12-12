import { ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsArray,
  IsInt,
  IsOptional,
  IsString,
  Min,
} from 'class-validator';

export class ModifierParametreDto {
  @ApiPropertyOptional({ example: 30, description: 'Poids du critère (entier ≥ 0)' })
  @IsOptional()
  @IsInt()
  @Min(0)
  poids?: number;

  @ApiPropertyOptional({ example: 500000, description: 'Seuil minimum (inclus)' })
  @IsOptional()
  @IsInt()
  min?: number;

  @ApiPropertyOptional({ example: 2000000, description: 'Seuil maximum (inclus)' })
  @IsOptional()
  @IsInt()
  max?: number;

  @ApiPropertyOptional({ example: 0, description: 'Seuil minimum exclu (valeur strictement supérieure)' })
  @IsOptional()
  @IsInt()
  minExclusif?: number;

  @ApiPropertyOptional({ example: ['62', '63'], description: 'Préfixes acceptés (code NAF)' })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  prefixes?: string[];

  @ApiPropertyOptional({ example: 'Grand Est', description: 'Valeur attendue (région)' })
  @IsOptional()
  @IsString()
  valeur?: string;
}
