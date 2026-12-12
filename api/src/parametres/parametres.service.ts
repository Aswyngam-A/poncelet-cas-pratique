import {
  BadRequestException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { eq } from 'drizzle-orm';
import { DATABASE, type Database } from '../db/database.module.js';
import { parametres } from '../db/schema.js';
import { parametresParDefaut } from '../scoring/parametres-par-defaut.js';
import type {
  Critere,
  ParametreCritere,
  Parametres,
} from '../scoring/scoring.types.js';

type LigneParametre = typeof parametres.$inferSelect;
export type ModificationParametre = Partial<ParametreCritere>;

const FIABILITE_ELEVEE = 'fiabilite_elevee';
const FIABILITE_MOYENNE = 'fiabilite_moyenne';

const sansNull = (ligne: LigneParametre): ParametreCritere => {
  const parametre: ParametreCritere = { poids: ligne.poids ?? 0 };
  if (ligne.min !== null) parametre.min = ligne.min;
  if (ligne.max !== null) parametre.max = ligne.max;
  if (ligne.minExclusif !== null) parametre.minExclusif = ligne.minExclusif;
  if (ligne.prefixes !== null) parametre.prefixes = ligne.prefixes;
  if (ligne.valeur !== null) parametre.valeur = ligne.valeur;
  return parametre;
};

@Injectable()
export class ParametresService {
  constructor(@Inject(DATABASE) private readonly db: Database) {}

  async initialiser(): Promise<void> {
    const existants = await this.db.select().from(parametres).limit(1);
    if (existants.length > 0) return;
    const lignes = Object.entries(parametresParDefaut.criteres).map(
      ([critere, parametre]) => ({ critere, ...parametre }),
    );
    await this.db.insert(parametres).values([
      ...lignes,
      { critere: FIABILITE_ELEVEE, min: parametresParDefaut.fiabilite.elevee },
      { critere: FIABILITE_MOYENNE, min: parametresParDefaut.fiabilite.moyenne },
    ]);
  }

  async charger(): Promise<Parametres> {
    const lignes = await this.db.select().from(parametres);
    const criteres: Partial<Record<Critere, ParametreCritere>> = {};
    let elevee = 0;
    let moyenne = 0;
    for (const ligne of lignes) {
      if (ligne.critere === FIABILITE_ELEVEE) elevee = ligne.min ?? 0;
      else if (ligne.critere === FIABILITE_MOYENNE) moyenne = ligne.min ?? 0;
      else criteres[ligne.critere as Critere] = sansNull(ligne);
    }
    return {
      criteres: criteres as Record<Critere, ParametreCritere>,
      fiabilite: { elevee, moyenne },
    };
  }

  async modifier(
    critere: string,
    modification: ModificationParametre,
  ): Promise<Parametres> {
    const demandees = Object.fromEntries(
      Object.entries(modification).filter(([, valeur]) => valeur !== undefined),
    );
    if (Object.keys(demandees).length === 0) {
      throw new BadRequestException('Aucune modification demandée');
    }
    const modifiees = await this.db
      .update(parametres)
      .set(demandees)
      .where(eq(parametres.critere, critere))
      .returning();
    if (modifiees.length === 0) {
      throw new NotFoundException(`Paramètre inconnu : ${critere}`);
    }
    return this.charger();
  }
}
