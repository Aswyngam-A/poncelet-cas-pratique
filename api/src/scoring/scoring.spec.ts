import { calculerScore, trierParScore } from './scoring.js';
import { parametresParDefaut } from './parametres-par-defaut.js';
import type { Entrees, Parametres } from './scoring.types.js';

const toutVide: Entrees = {
  chiffreAffaires: null,
  effectif: null,
  naf: null,
  region: null,
  resultatNet: null,
  sourceIndisponible: false,
};

const toutCorrespond: Entrees = {
  chiffreAffaires: 1200000,
  effectif: 12,
  naf: '6201Z',
  region: 'Grand Est',
  resultatNet: 85000,
  sourceIndisponible: false,
};

const aucunNeCorrespond: Entrees = {
  chiffreAffaires: 3500000,
  effectif: 45,
  naf: '4711F',
  region: 'Île-de-France',
  resultatNet: -20000,
  sourceIndisponible: false,
};

const statutDe = (entrees: Entrees, critere: string) =>
  calculerScore(entrees, parametresParDefaut).criteres.find(
    (c) => c.critere === critere,
  )?.statut;

describe('calculerScore', () => {
  it('tous les critères correspondent', () => {
    const r = calculerScore(toutCorrespond, parametresParDefaut);
    expect(r.score).toBe(100);
    expect(r.completude).toBe(100);
    expect(r.scoreMin).toBe(100);
    expect(r.scoreMax).toBe(100);
    expect(r.fiabilite).toBe('élevée');
    expect(r.texte).toBe('100 % calculé sur 100 % des critères');
    expect(r.incompletPour).toBeUndefined();
  });

  it('aucun critère ne correspond', () => {
    const r = calculerScore(aucunNeCorrespond, parametresParDefaut);
    expect(r.score).toBe(0);
    expect(r.completude).toBe(100);
    expect(r.criteres.every((c) => c.statut === 'ne_correspond_pas')).toBe(true);
  });

  it('retire les critères inconnus et renormalise les poids', () => {
    const r = calculerScore(
      { ...toutCorrespond, effectif: null, resultatNet: null },
      parametresParDefaut,
    );
    expect(r.completude).toBe(70);
    expect(r.score).toBe(100);
    const partiel = calculerScore(
      { ...toutCorrespond, region: 'Hauts-de-France', effectif: null },
      parametresParDefaut,
    );
    expect(partiel.completude).toBe(80);
    expect(partiel.score).toBeCloseTo(65 / 80 * 100);
  });

  it('tout inconnu : score null et complétude 0', () => {
    const r = calculerScore(toutVide, parametresParDefaut);
    expect(r.score).toBeNull();
    expect(r.completude).toBe(0);
    expect(r.scoreMin).toBe(0);
    expect(r.scoreMax).toBe(100);
    expect(r.fiabilite).toBe('faible');
    expect(r.texte).toBe('Score non calculable (0 % des critères connus)');
  });

  it('critères indisponibles : retirés du calcul et signalés', () => {
    const r = calculerScore(
      { ...toutCorrespond, effectif: null, resultatNet: null, sourceIndisponible: true },
      parametresParDefaut,
    );
    expect(statutDe({ ...toutCorrespond, effectif: null, sourceIndisponible: true }, 'effectif')).toBe('indisponible');
    expect(r.completude).toBe(70);
    expect(r.score).toBe(100);
    expect(r.incompletPour).toBe('source_indisponible');
  });

  it('une source en panne ne rend pas indisponible une valeur déjà connue', () => {
    expect(statutDe({ ...toutCorrespond, sourceIndisponible: true }, 'effectif')).toBe('correspond');
  });

  it('une source en panne ne touche pas les critères que le registre ne remplit pas', () => {
    expect(statutDe({ ...toutVide, sourceIndisponible: true }, 'naf')).toBe('inconnu');
    expect(statutDe({ ...toutVide, sourceIndisponible: true }, 'resultat_net')).toBe('indisponible');
  });

  it('respecte les bornes des seuils', () => {
    expect(statutDe({ ...toutCorrespond, chiffreAffaires: 500000 }, 'chiffre_affaires')).toBe('correspond');
    expect(statutDe({ ...toutCorrespond, chiffreAffaires: 2000000 }, 'chiffre_affaires')).toBe('correspond');
    expect(statutDe({ ...toutCorrespond, chiffreAffaires: 499999 }, 'chiffre_affaires')).toBe('ne_correspond_pas');
    expect(statutDe({ ...toutCorrespond, effectif: 5 }, 'effectif')).toBe('correspond');
    expect(statutDe({ ...toutCorrespond, effectif: 30 }, 'effectif')).toBe('correspond');
    expect(statutDe({ ...toutCorrespond, effectif: 31 }, 'effectif')).toBe('ne_correspond_pas');
    expect(statutDe({ ...toutCorrespond, resultatNet: 0 }, 'resultat_net')).toBe('ne_correspond_pas');
    expect(statutDe({ ...toutCorrespond, naf: '6311Z' }, 'naf')).toBe('correspond');
    expect(statutDe({ ...toutCorrespond, naf: '7022Z' }, 'naf')).toBe('ne_correspond_pas');
  });

  it('Delta Info : score 100, complétude 70, fourchette de 70 à 100', () => {
    const deltaInfo: Entrees = {
      ...toutVide,
      chiffreAffaires: 800000,
      naf: '6202A',
      region: 'Grand Est',
    };
    const r = calculerScore(deltaInfo, parametresParDefaut);
    expect(r.score).toBe(100);
    expect(r.completude).toBe(70);
    expect(r.scoreMin).toBe(70);
    expect(r.scoreMax).toBe(100);
    expect(r.fiabilite).toBe('moyenne');
    expect(r.texte).toBe('100 % calculé sur 70 % des critères');
  });

  it('la fourchette se resserre sur le score quand tout est connu', () => {
    const r = calculerScore(aucunNeCorrespond, parametresParDefaut);
    expect(r.scoreMin).toBe(r.score);
    expect(r.scoreMax).toBe(r.score);
  });

  it("arrondit à l'entier le plus proche dans le texte", () => {
    const r = calculerScore(
      { ...toutCorrespond, region: 'Hauts-de-France', effectif: null },
      parametresParDefaut,
    );
    expect(r.texte).toBe('81 % calculé sur 80 % des critères');
  });

  it('étiquette de fiabilité selon la complétude', () => {
    const fiabilite = (entrees: Entrees) =>
      calculerScore(entrees, parametresParDefaut).fiabilite;
    expect(fiabilite(toutCorrespond)).toBe('élevée');
    expect(fiabilite({ ...toutCorrespond, effectif: null, resultatNet: null })).toBe('moyenne');
    expect(fiabilite({ ...toutCorrespond, effectif: null })).toBe('élevée');
    expect(fiabilite({ ...toutVide, region: 'Grand Est', resultatNet: 1 })).toBe('faible');
    expect(fiabilite({ ...toutVide, chiffreAffaires: 1000000, effectif: 10 })).toBe('moyenne');
  });

  it("garde le même ordre de critères quel que soit l'ordre des paramètres", () => {
    const inverses = {
      ...parametresParDefaut,
      criteres: Object.fromEntries(
        Object.entries(parametresParDefaut.criteres).reverse(),
      ) as Parametres['criteres'],
    };
    const ordre = (p: Parametres) =>
      calculerScore(toutCorrespond, p).criteres.map((c) => c.critere);
    expect(ordre(inverses)).toEqual(ordre(parametresParDefaut));
  });

  it('utilise les poids et seuils reçus, sans valeur codée en dur', () => {
    const parametres = {
      ...parametresParDefaut,
      criteres: {
        ...parametresParDefaut.criteres,
        region: { poids: 55, valeur: 'Grand Est' },
      },
    };
    const r = calculerScore(
      { ...toutCorrespond, chiffreAffaires: 3000000, effectif: 99, naf: '1', resultatNet: -1 },
      parametres,
    );
    expect(r.score).toBeCloseTo(55 / 140 * 100);
    const seuils = {
      ...parametresParDefaut,
      fiabilite: { elevee: 100, moyenne: 101 },
    };
    expect(calculerScore(toutCorrespond, seuils).fiabilite).toBe('élevée');
    expect(
      calculerScore({ ...toutCorrespond, effectif: null }, seuils).fiabilite,
    ).toBe('faible');
  });
});

describe('trierParScore', () => {
  it('trie par score décroissant, puis complétude décroissante, score null à la fin', () => {
    const lignes = [
      { nom: 'nul', score: null, completude: 0 },
      { nom: 'b', score: 80, completude: 50 },
      { nom: 'a', score: 80, completude: 100 },
      { nom: 'c', score: 100, completude: 20 },
      { nom: 'd', score: 0, completude: 100 },
    ];
    expect(trierParScore(lignes).map((l) => l.nom)).toEqual(['c', 'a', 'b', 'd', 'nul']);
  });

  it('ne modifie pas le tableau reçu', () => {
    const lignes = [
      { score: 1, completude: 1 },
      { score: 2, completude: 1 },
    ];
    trierParScore(lignes);
    expect(lignes[0].score).toBe(1);
  });
});
