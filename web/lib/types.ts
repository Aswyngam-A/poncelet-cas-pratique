export type Utilisateur = 'Horus' | 'Strong';
export type Critere =
  | 'chiffre_affaires'
  | 'effectif'
  | 'naf'
  | 'region'
  | 'resultat_net';
export type Statut =
  | 'correspond'
  | 'ne_correspond_pas'
  | 'inconnu'
  | 'indisponible';
export type Fiabilite = 'élevée' | 'moyenne' | 'faible';

export interface Resultat {
  score: number | null;
  completude: number;
  scoreMin: number;
  scoreMax: number;
  fiabilite: Fiabilite;
  incompletPour?: 'source_indisponible';
  texte: string;
}

export interface LigneCible extends Resultat {
  siren: string;
  nom: string;
  entite: string;
  calculId: number;
}

export interface DetailCritere {
  critere: Critere;
  statut: Statut;
  poids: number;
  valeur: number | string | null;
  origine: 'csv' | 'registre' | null;
  date: string | null;
}

export interface DetailCible {
  siren: string;
  nom: string;
  entite: string;
  statutRegistre: 'non_tente' | 'ok' | 'indisponible';
  calculId: number;
  resultat: Resultat;
  criteres: DetailCritere[];
}
