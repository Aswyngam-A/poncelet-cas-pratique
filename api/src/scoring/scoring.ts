import type {
  Critere,
  Entrees,
  Fiabilite,
  ParametreCritere,
  Parametres,
  Resultat,
  ResultatCritere,
  Statut,
} from './scoring.types.js';

const ordreDesCriteres: Critere[] = [
  'chiffre_affaires',
  'effectif',
  'naf',
  'region',
  'resultat_net',
];

const criteresRemplisParLeRegistre: Critere[] = ['effectif', 'resultat_net'];

const valeurDuCritere = (
  critere: Critere,
  entrees: Entrees,
): number | string | null => {
  switch (critere) {
    case 'chiffre_affaires':
      return entrees.chiffreAffaires;
    case 'effectif':
      return entrees.effectif;
    case 'naf':
      return entrees.naf;
    case 'region':
      return entrees.region;
    case 'resultat_net':
      return entrees.resultatNet;
  }
};

const correspond = (
  valeur: number | string,
  parametre: ParametreCritere,
): boolean => {
  if (typeof valeur === 'string') {
    if (parametre.prefixes) {
      return parametre.prefixes.some((prefixe) => valeur.startsWith(prefixe));
    }
    return valeur === parametre.valeur;
  }
  if (parametre.min !== undefined && valeur < parametre.min) return false;
  if (parametre.max !== undefined && valeur > parametre.max) return false;
  if (parametre.minExclusif !== undefined && valeur <= parametre.minExclusif) {
    return false;
  }
  return true;
};

const statutDuCritere = (
  critere: Critere,
  entrees: Entrees,
  parametre: ParametreCritere,
): Statut => {
  const valeur = valeurDuCritere(critere, entrees);
  if (valeur === null) {
    const registreEnPanne =
      entrees.sourceIndisponible &&
      criteresRemplisParLeRegistre.includes(critere);
    return registreEnPanne ? 'indisponible' : 'inconnu';
  }
  return correspond(valeur, parametre) ? 'correspond' : 'ne_correspond_pas';
};

const somme = (criteres: ResultatCritere[]): number =>
  criteres.reduce((total, c) => total + c.poids, 0);

const fiabiliteDepuis = (
  completude: number,
  seuils: Parametres['fiabilite'],
): Fiabilite => {
  if (completude >= seuils.elevee) return 'élevée';
  if (completude >= seuils.moyenne) return 'moyenne';
  return 'faible';
};

const texteDepuis = (score: number | null, completude: number): string => {
  if (score === null) {
    return 'Score non calculable (0 % des critères connus)';
  }
  return `${Math.round(score)} % calculé sur ${Math.round(completude)} % des critères`;
};

export const calculerScore = (
  entrees: Entrees,
  parametres: Parametres,
): Resultat => {
  const criteres: ResultatCritere[] = ordreDesCriteres.map((critere) => ({
    critere,
    statut: statutDuCritere(critere, entrees, parametres.criteres[critere]),
    poids: parametres.criteres[critere].poids,
  }));

  const parStatut = (...statuts: Statut[]) =>
    criteres.filter((c) => statuts.includes(c.statut));

  const poidsTotal = somme(criteres);
  const poidsCorrespond = somme(parStatut('correspond'));
  const poidsConnus = somme(parStatut('correspond', 'ne_correspond_pas'));
  const poidsManquants = somme(parStatut('inconnu', 'indisponible'));

  const score = poidsConnus === 0 ? null : (poidsCorrespond / poidsConnus) * 100;
  const completude = (poidsConnus / poidsTotal) * 100;

  return {
    criteres,
    score,
    completude,
    scoreMin: (poidsCorrespond / poidsTotal) * 100,
    scoreMax: ((poidsCorrespond + poidsManquants) / poidsTotal) * 100,
    fiabilite: fiabiliteDepuis(completude, parametres.fiabilite),
    incompletPour:
      parStatut('indisponible').length > 0 ? 'source_indisponible' : undefined,
    texte: texteDepuis(score, completude),
  };
};

export const trierParScore = <T extends { score: number | null; completude: number }>(
  lignes: T[],
): T[] =>
  [...lignes].sort((a, b) => {
    if (a.score === null && b.score === null) return b.completude - a.completude;
    if (a.score === null) return 1;
    if (b.score === null) return -1;
    if (b.score !== a.score) return b.score - a.score;
    return b.completude - a.completude;
  });
