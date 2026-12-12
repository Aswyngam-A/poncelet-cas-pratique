import { parserCsv } from './csv.js';

describe('parserCsv', () => {
  const texte = [
    'siren,nom,entite,chiffre_affaires,effectif,naf,region,resultat_net',
    '111111111,Alpha Logiciels,Horus,1200000,12,6201Z,Grand Est,85000',
    '444444444,Delta Info,Horus,800000,,6202A,Grand Est,',
    '',
  ].join('\n');

  it('lit chaque ligne avec les noms du brief', () => {
    expect(parserCsv(texte)[0]).toEqual({
      siren: '111111111',
      nom: 'Alpha Logiciels',
      entite: 'Horus',
      chiffreAffaires: 1200000,
      effectif: 12,
      naf: '6201Z',
      region: 'Grand Est',
      resultatNet: 85000,
    });
  });

  it('une cellule vide devient null, jamais 0', () => {
    const delta = parserCsv(texte)[1];
    expect(delta.effectif).toBeNull();
    expect(delta.resultatNet).toBeNull();
  });

  it('ignore les lignes vides', () => {
    expect(parserCsv(texte)).toHaveLength(2);
  });

  it('garde un résultat net négatif', () => {
    const ligne = '3,Gamma,Horus,3500000,45,6311Z,Île-de-France,-20000';
    expect(parserCsv(`entete\n${ligne}`)[0].resultatNet).toBe(-20000);
  });
});
