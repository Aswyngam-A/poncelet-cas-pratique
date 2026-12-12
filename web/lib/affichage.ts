import type { Critere, Fiabilite, Statut } from './types';

const espaceNormal = (texte: string): string => texte.replace(/[  ]/g, ' ');

export const formaterPourcentage = (valeur: number): string =>
  `${Math.round(valeur)} %`;

export const texteFourchette = (scoreMin: number, scoreMax: number): string => {
  if (Math.round(scoreMin) === Math.round(scoreMax)) {
    return 'toutes les données sont connues';
  }
  return `entre ${Math.round(scoreMin)} et ${formaterPourcentage(scoreMax)}`;
};

const libellesStatut: Record<Statut, string> = {
  correspond: 'Correspond',
  ne_correspond_pas: 'Ne correspond pas',
  inconnu: 'Inconnu',
  indisponible: 'Indisponible',
};

const libellesCritere: Record<Critere, string> = {
  chiffre_affaires: "Chiffre d'affaires",
  effectif: 'Effectif',
  naf: 'Code NAF',
  region: 'Région',
  resultat_net: 'Résultat net',
};

export const libelleStatut = (statut: Statut): string => libellesStatut[statut];

export const libelleCritere = (critere: Critere): string =>
  libellesCritere[critere];

export const libelleFiabilite = (fiabilite: Fiabilite): string =>
  `Fiabilité ${fiabilite}`;

export const libelleOrigine = (
  origine: 'csv' | 'registre' | null,
  date: string | null,
): string => {
  if (origine === null) return '—';
  if (origine === 'csv' || date === null) return 'CSV';
  return `Registre, le ${new Date(date).toLocaleDateString('fr-FR')}`;
};

export const formaterValeur = (
  critere: Critere,
  valeur: number | string | null,
): string => {
  if (valeur === null) return '—';
  if (typeof valeur === 'string') return valeur;
  const nombre = espaceNormal(valeur.toLocaleString('fr-FR'));
  const montant = critere === 'chiffre_affaires' || critere === 'resultat_net';
  return montant ? `${nombre} €` : nombre;
};

export const messageEnrichissement = (
  statutRegistre: 'non_tente' | 'ok' | 'indisponible',
): string =>
  statutRegistre === 'indisponible'
    ? 'Registre injoignable : enrichissement impossible pour le moment.'
    : 'Enrichissement terminé.';
