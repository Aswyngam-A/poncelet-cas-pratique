export interface DonneesRegistre {
  effectif: number;
  resultatNet: number;
}

export const donneesRegistre: Record<string, DonneesRegistre> = {
  '111111111': { effectif: 99, resultatNet: 1 },
  '222222222': { effectif: 9, resultatNet: 30000 },
  '333333333': { effectif: 50, resultatNet: -10000 },
  '444444444': { effectif: 15, resultatNet: 42000 },
};
