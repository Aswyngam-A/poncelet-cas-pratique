import { Injectable, OnApplicationBootstrap } from '@nestjs/common';
import { ImportService } from './cibles/import.service.js';
import { ParametresService } from './parametres/parametres.service.js';

@Injectable()
export class InitialisationService implements OnApplicationBootstrap {
  constructor(
    private readonly parametres: ParametresService,
    private readonly importService: ImportService,
  ) {}

  async onApplicationBootstrap(): Promise<void> {
    await this.parametres.initialiser();
    await this.importService.importerSiVide(
      process.env.CSV_CIBLES ?? 'data/cibles.csv',
    );
  }
}
