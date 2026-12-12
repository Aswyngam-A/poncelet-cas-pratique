import { Module } from '@nestjs/common';
import { AppController } from './app.controller.js';
import { CalculsController } from './calculs/calculs.controller.js';
import { CalculsService } from './calculs/calculs.service.js';
import { CiblesController } from './cibles/cibles.controller.js';
import { CiblesService } from './cibles/cibles.service.js';
import { EnrichissementService } from './cibles/enrichissement.service.js';
import { ImportService } from './cibles/import.service.js';
import { DatabaseModule } from './db/database.module.js';
import { InitialisationService } from './initialisation.service.js';
import { RegistreClient } from './registre/registre.client.js';
import { RegistreController } from './registre/registre.controller.js';
import { ParametresController } from './parametres/parametres.controller.js';
import { ParametresService } from './parametres/parametres.service.js';

@Module({
  imports: [DatabaseModule],
  controllers: [
    AppController,
    CiblesController,
    CalculsController,
    ParametresController,
    RegistreController,
  ],
  providers: [
    ParametresService,
    CalculsService,
    CiblesService,
    EnrichissementService,
    RegistreClient,
    ImportService,
    InitialisationService,
  ],
})
export class AppModule {}
