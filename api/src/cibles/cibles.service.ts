import {
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { desc, eq } from 'drizzle-orm';
import { DATABASE, type Database } from '../db/database.module.js';
import { calculs, cibles } from '../db/schema.js';
import { trierParScore } from '../scoring/scoring.js';
import type { Critere, Entrees, Resultat } from '../scoring/scoring.types.js';

export type Cible = typeof cibles.$inferSelect;

const detailParCritere = (
  cible: Cible,
  entrees: Entrees,
): Record<Critere, { valeur: number | string | null; origine: string | null; date: Date | null }> => {
  const importe = <T>(valeur: T | null) => ({
    valeur,
    origine: valeur === null ? null : 'csv',
    date: null,
  });
  return {
    chiffre_affaires: importe(entrees.chiffreAffaires),
    effectif: {
      valeur: entrees.effectif,
      origine: cible.effectifOrigine,
      date: cible.effectifDate,
    },
    naf: importe(entrees.naf),
    region: importe(entrees.region),
    resultat_net: {
      valeur: entrees.resultatNet,
      origine: cible.resultatNetOrigine,
      date: cible.resultatNetDate,
    },
  };
};

const sansCriteres = ({ criteres: _criteres, ...resultat }: Resultat) => resultat;

@Injectable()
export class CiblesService {
  constructor(@Inject(DATABASE) private readonly db: Database) {}

  async trouverPourEntite(siren: string, entite: string): Promise<Cible> {
    const [cible] = await this.db
      .select()
      .from(cibles)
      .where(eq(cibles.siren, siren));
    if (!cible) throw new NotFoundException(`Cible inconnue : ${siren}`);
    if (cible.entite !== entite) {
      throw new ForbiddenException("Cette cible appartient à une autre entité");
    }
    return cible;
  }

  async lister(entite: string) {
    const lignes = await this.db
      .selectDistinctOn([calculs.siren], {
        siren: cibles.siren,
        nom: cibles.nom,
        entite: cibles.entite,
        calculId: calculs.id,
        resultat: calculs.resultat,
      })
      .from(cibles)
      .innerJoin(calculs, eq(calculs.siren, cibles.siren))
      .where(eq(cibles.entite, entite))
      .orderBy(calculs.siren, desc(calculs.id));

    return trierParScore(
      lignes.map(({ resultat, ...cible }) => ({
        ...cible,
        ...sansCriteres(resultat),
      })),
    );
  }

  async detailler(siren: string, entite: string) {
    const cible = await this.trouverPourEntite(siren, entite);
    const [calcul] = await this.db
      .select()
      .from(calculs)
      .where(eq(calculs.siren, siren))
      .orderBy(desc(calculs.id))
      .limit(1);
    const details = detailParCritere(cible, calcul.entrees);
    return {
      ...cible,
      calculId: calcul.id,
      resultat: sansCriteres(calcul.resultat),
      criteres: calcul.resultat.criteres.map((critere) => ({
        ...critere,
        ...details[critere.critere],
      })),
    };
  }
}
