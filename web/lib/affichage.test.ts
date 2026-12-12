import { describe, expect, it } from 'vitest';
import {
  formaterPourcentage,
  formaterValeur,
  libelleCritere,
  libelleFiabilite,
  libelleOrigine,
  libelleStatut,
  messageEnrichissement,
  texteFourchette,
} from './affichage';

describe('formaterPourcentage', () => {
  it("arrondit à l'entier le plus proche", () => {
    expect(formaterPourcentage(81.25)).toBe('81 %');
    expect(formaterPourcentage(58.6)).toBe('59 %');
    expect(formaterPourcentage(100)).toBe('100 %');
    expect(formaterPourcentage(0)).toBe('0 %');
  });
});

describe('texteFourchette', () => {
  it('écrit « entre X et Y % »', () => {
    expect(texteFourchette(70, 100)).toBe('entre 70 et 100 %');
    expect(texteFourchette(0, 100)).toBe('entre 0 et 100 %');
  });

  it('arrondit les deux bornes', () => {
    expect(texteFourchette(58.33, 83.3)).toBe('entre 58 et 83 %');
  });

  it('dit que le score est définitif quand les deux bornes sont égales', () => {
    expect(texteFourchette(100, 100)).toBe('toutes les données sont connues');
  });
});

describe('libellés', () => {
  it('statuts, toujours en toutes lettres', () => {
    expect(libelleStatut('correspond')).toBe('Correspond');
    expect(libelleStatut('ne_correspond_pas')).toBe('Ne correspond pas');
    expect(libelleStatut('inconnu')).toBe('Inconnu');
    expect(libelleStatut('indisponible')).toBe('Indisponible');
  });

  it('critères', () => {
    expect(libelleCritere('chiffre_affaires')).toBe("Chiffre d'affaires");
    expect(libelleCritere('naf')).toBe('Code NAF');
    expect(libelleCritere('resultat_net')).toBe('Résultat net');
  });

  it('fiabilité avec le mot Fiabilité', () => {
    expect(libelleFiabilite('élevée')).toBe('Fiabilité élevée');
    expect(libelleFiabilite('moyenne')).toBe('Fiabilité moyenne');
    expect(libelleFiabilite('faible')).toBe('Fiabilité faible');
  });
});

describe('libelleOrigine', () => {
  it('CSV', () => {
    expect(libelleOrigine('csv', null)).toBe('CSV');
  });

  it('registre avec la date', () => {
    expect(libelleOrigine('registre', '2026-12-12T10:00:00.000Z')).toBe(
      'Registre, le 12/12/2026',
    );
  });

  it('aucune origine quand la valeur est vide', () => {
    expect(libelleOrigine(null, null)).toBe('—');
  });
});

describe('formaterValeur', () => {
  it('une valeur vide reste un tiret, jamais 0', () => {
    expect(formaterValeur('effectif', null)).toBe('—');
    expect(formaterValeur('resultat_net', null)).toBe('—');
  });

  it('montants en euros', () => {
    expect(formaterValeur('chiffre_affaires', 1200000)).toBe('1 200 000 €');
    expect(formaterValeur('resultat_net', -20000)).toBe('-20 000 €');
  });

  it('effectif, NAF et région tels quels', () => {
    expect(formaterValeur('effectif', 12)).toBe('12');
    expect(formaterValeur('naf', '6201Z')).toBe('6201Z');
    expect(formaterValeur('region', 'Grand Est')).toBe('Grand Est');
  });
});

describe('messageEnrichissement', () => {
  it('registre disponible : enrichissement terminé', () => {
    expect(messageEnrichissement('ok')).toBe('Enrichissement terminé.');
  });

  it('registre indisponible : le dit clairement', () => {
    expect(messageEnrichissement('indisponible')).toBe(
      'Registre injoignable : enrichissement impossible pour le moment.',
    );
  });
});
