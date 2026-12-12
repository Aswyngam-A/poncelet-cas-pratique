import type { INestApplication } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

export const configurerSwagger = (app: INestApplication): void => {
  const configuration = new DocumentBuilder()
    .setTitle('Notation des cibles d’acquisition')
    .setDescription(
      'Jetons : token-horus (entité Horus) et token-strong (entité Strong), en en-tête Authorization: Bearer <jeton>.',
    )
    .setVersion('1.0')
    .addBearerAuth()
    .build();
  SwaggerModule.setup('docs', app, SwaggerModule.createDocument(app, configuration));
};
