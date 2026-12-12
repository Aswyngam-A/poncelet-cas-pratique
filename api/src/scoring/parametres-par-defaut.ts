import type { Parametres } from './scoring.types.js';

export const parametresParDefaut: Parametres = {
  criteres: {
    chiffre_affaires: { poids: 30, min: 500000, max: 2000000 },
    effectif: { poids: 20, min: 5, max: 30 },
    naf: { poids: 25, prefixes: ['62', '63'] },
    region: { poids: 15, valeur: 'Grand Est' },
    resultat_net: { poids: 10, minExclusif: 0 },
  },
  fiabilite: { elevee: 80, moyenne: 50 },
};
