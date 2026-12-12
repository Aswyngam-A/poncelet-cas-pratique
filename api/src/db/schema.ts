import {
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
} from 'drizzle-orm/pg-core';
import type {
  Entrees,
  Parametres,
  Resultat,
} from '../scoring/scoring.types.js';

export const cibles = pgTable('cibles', {
  siren: text('siren').primaryKey(),
  nom: text('nom').notNull(),
  entite: text('entite').notNull(),
  chiffreAffaires: integer('chiffre_affaires'),
  effectif: integer('effectif'),
  naf: text('naf'),
  region: text('region'),
  resultatNet: integer('resultat_net'),
  effectifOrigine: text('effectif_origine'),
  effectifDate: timestamp('effectif_date'),
  resultatNetOrigine: text('resultat_net_origine'),
  resultatNetDate: timestamp('resultat_net_date'),
  statutRegistre: text('statut_registre').notNull().default('non_tente'),
});

export const parametres = pgTable('parametres', {
  critere: text('critere').primaryKey(),
  poids: integer('poids'),
  min: integer('min'),
  max: integer('max'),
  minExclusif: integer('min_exclusif'),
  prefixes: jsonb('prefixes').$type<string[]>(),
  valeur: text('valeur'),
});

export const calculs = pgTable('calculs', {
  id: serial('id').primaryKey(),
  siren: text('siren')
    .notNull()
    .references(() => cibles.siren),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  entrees: jsonb('entrees').$type<Entrees>().notNull(),
  parametres: jsonb('parametres').$type<Parametres>().notNull(),
  resultat: jsonb('resultat').$type<Resultat>().notNull(),
});
