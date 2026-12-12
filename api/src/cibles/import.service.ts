import { readFile } from 'node:fs/promises';
import { Inject, Injectable } from '@nestjs/common';
import { DATABASE, type Database } from '../db/database.module.js';
import { cibles } from '../db/schema.js';
import { CalculsService } from '../calculs/calculs.service.js';
import { parserCsv, type LigneCsv } from './csv.js';

const origineCsv = (valeur: number | null, date: Date) =>
  valeur === null ? { origine: null, date: null } : { origine: 'csv', date };

const cibleDepuis = (ligne: LigneCsv, date: Date): typeof cibles.$inferInsert => ({
  ...ligne,
  effectifOrigine: origineCsv(ligne.effectif, date).origine,
  effectifDate: origineCsv(ligne.effectif, date).date,
  resultatNetOrigine: origineCsv(ligne.resultatNet, date).origine,
  resultatNetDate: origineCsv(ligne.resultatNet, date).date,
});

@Injectable()
export class ImportService {
  constructor(
    @Inject(DATABASE) private readonly db: Database,
    private readonly calculsService: CalculsService,
  ) {}

  async importerSiVide(cheminCsv: string): Promise<void> {
    const existantes = await this.db.select().from(cibles).limit(1);
    if (existantes.length > 0) return;

    const lignes = parserCsv(await readFile(cheminCsv, 'utf-8'));
    const date = new Date();
    await this.db.insert(cibles).values(lignes.map((l) => cibleDepuis(l, date)));
    for (const ligne of lignes) {
      await this.calculsService.calculer(ligne.siren);
    }
  }
}
