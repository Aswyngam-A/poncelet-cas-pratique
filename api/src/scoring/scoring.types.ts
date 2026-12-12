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

export interface Entrees {
  chiffreAffaires: number | null;
  effectif: number | null;
  naf: string | null;
  region: string | null;
  resultatNet: number | null;
  sourceIndisponible: boolean;
}

export interface ParametreCritere {
  poids: number;
  min?: number;
  max?: number;
  minExclusif?: number;
  prefixes?: string[];
  valeur?: string;
}

export interface Parametres {
  criteres: Record<Critere, ParametreCritere>;
  fiabilite: { elevee: number; moyenne: number };
}

export interface ResultatCritere {
  critere: Critere;
  statut: Statut;
  poids: number;
}

export interface Resultat {
  criteres: ResultatCritere[];
  score: number | null;
  completude: number;
  scoreMin: number;
  scoreMax: number;
  fiabilite: Fiabilite;
  incompletPour?: 'source_indisponible';
  texte: string;
}
