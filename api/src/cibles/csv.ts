export interface LigneCsv {
  siren: string;
  nom: string;
  entite: string;
  chiffreAffaires: number | null;
  effectif: number | null;
  naf: string | null;
  region: string | null;
  resultatNet: number | null;
}

const texteOuNull = (cellule: string): string | null =>
  cellule === '' ? null : cellule;

const nombreOuNull = (cellule: string): number | null =>
  cellule === '' ? null : Number(cellule);

export const parserCsv = (texte: string): LigneCsv[] =>
  texte
    .split('\n')
    .slice(1)
    .filter((ligne) => ligne.trim() !== '')
    .map((ligne) => {
      const [siren, nom, entite, chiffreAffaires, effectif, naf, region, resultatNet] =
        ligne.trim().split(',');
      return {
        siren,
        nom,
        entite,
        chiffreAffaires: nombreOuNull(chiffreAffaires),
        effectif: nombreOuNull(effectif),
        naf: texteOuNull(naf),
        region: texteOuNull(region),
        resultatNet: nombreOuNull(resultatNet),
      };
    });
