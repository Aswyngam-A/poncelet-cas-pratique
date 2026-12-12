import { Module } from '@nestjs/common';
import { AppController } from './app.controller.js';
import { CalculsService } from './calculs/calculs.service.js';
import { CiblesController } from './cibles/cibles.controller.js';
import { CiblesService } from './cibles/cibles.service.js';
import { ImportService } from './cibles/import.service.js';
import { DatabaseModule } from './db/database.module.js';
import { InitialisationService } from './initialisation.service.js';
import { ParametresService } from './parametres/parametres.service.js';

@Module({
  imports: [DatabaseModule],
  controllers: [AppController, CiblesController],
  providers: [
    ParametresService,
    CalculsService,
    CiblesService,
    ImportService,
    InitialisationService,
  ],
})
export class AppModule {}
