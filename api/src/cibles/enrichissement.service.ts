import { Inject, Injectable } from '@nestjs/common';
import { eq } from 'drizzle-orm';
import { CalculsService, type Calcul } from '../calculs/calculs.service.js';
import { DATABASE, type Database } from '../db/database.module.js';
import { cibles } from '../db/schema.js';
import type { DonneesRegistre } from '../registre/donnees-registre.js';
import { RegistreClient } from '../registre/registre.client.js';
import { CiblesService, type Cible } from './cibles.service.js';

type Tentative =
  | { statut: 'ok'; donnees: DonneesRegistre | null }
  | { statut: 'indisponible' };

const valeursARemplir = (
  cible: Cible,
  donnees: DonneesRegistre | null,
  date: Date,
): Partial<typeof cibles.$inferInsert> => {
  const remplissage: Partial<typeof cibles.$inferInsert> = {};
  if (donnees && cible.effectif === null) {
    remplissage.effectif = donnees.effectif;
    remplissage.effectifOrigine = 'registre';
    remplissage.effectifDate = date;
  }
  if (donnees && cible.resultatNet === null) {
    remplissage.resultatNet = donnees.resultatNet;
    remplissage.resultatNetOrigine = 'registre';
    remplissage.resultatNetDate = date;
  }
  return remplissage;
};

@Injectable()
export class EnrichissementService {
  constructor(
    @Inject(DATABASE) private readonly db: Database,
    private readonly ciblesService: CiblesService,
    private readonly calculsService: CalculsService,
    private readonly registreClient: RegistreClient,
  ) {}

  async enrichir(
    siren: string,
    entite: string,
    forcerPanne: boolean,
  ): Promise<Calcul> {
    const cible = await this.ciblesService.trouverPourEntite(siren, entite);
    const tentative = await this.interrogerLeRegistre(siren, forcerPanne);
    const remplissage =
      tentative.statut === 'ok'
        ? valeursARemplir(cible, tentative.donnees, new Date())
        : {};
    await this.db
      .update(cibles)
      .set({ ...remplissage, statutRegistre: tentative.statut })
      .where(eq(cibles.siren, siren));
    return this.calculsService.calculer(siren);
  }

  private async interrogerLeRegistre(
    siren: string,
    forcerPanne: boolean,
  ): Promise<Tentative> {
    try {
      const donnees = await this.registreClient.chercher(siren, forcerPanne);
      return { statut: 'ok', donnees };
    } catch {
      return { statut: 'indisponible' };
    }
  }
}
