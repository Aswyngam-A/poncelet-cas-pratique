import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { eq } from 'drizzle-orm';
import { DATABASE, type Database } from '../db/database.module.js';
import { calculs, cibles } from '../db/schema.js';
import { ParametresService } from '../parametres/parametres.service.js';
import { calculerScore } from '../scoring/scoring.js';
import type { Entrees, Resultat } from '../scoring/scoring.types.js';

type Cible = typeof cibles.$inferSelect;
export type Calcul = typeof calculs.$inferSelect;

const entreesDepuis = (cible: Cible): Entrees => ({
  chiffreAffaires: cible.chiffreAffaires,
  effectif: cible.effectif,
  naf: cible.naf,
  region: cible.region,
  resultatNet: cible.resultatNet,
  sourceIndisponible: cible.statutRegistre === 'indisponible',
});

@Injectable()
export class CalculsService {
  constructor(
    @Inject(DATABASE) private readonly db: Database,
    private readonly parametresService: ParametresService,
  ) {}

  async calculer(siren: string): Promise<Calcul> {
    const [cible] = await this.db
      .select()
      .from(cibles)
      .where(eq(cibles.siren, siren));
    if (!cible) throw new NotFoundException(`Cible inconnue : ${siren}`);

    const entrees = entreesDepuis(cible);
    const parametres = await this.parametresService.charger();
    const resultat = calculerScore(entrees, parametres);
    const [calcul] = await this.db
      .insert(calculs)
      .values({ siren, entrees, parametres, resultat })
      .returning();
    return calcul;
  }

  async trouver(id: number): Promise<Calcul> {
    const [calcul] = await this.db
      .select()
      .from(calculs)
      .where(eq(calculs.id, id));
    if (!calcul) throw new NotFoundException(`Calcul inconnu : ${id}`);
    return calcul;
  }

  async rejouer(id: number): Promise<Resultat> {
    const calcul = await this.trouver(id);
    return calculerScore(calcul.entrees, calcul.parametres);
  }
}
