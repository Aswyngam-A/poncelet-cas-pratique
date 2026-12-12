import type { DetailCible, LigneCible, Utilisateur } from './types';

const adresseApi = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001';

const jetons: Record<Utilisateur, string> = {
  Horus: 'token-horus',
  Strong: 'token-strong',
};

const appeler = async <T>(
  utilisateur: Utilisateur,
  chemin: string,
  methode: 'GET' | 'POST' = 'GET',
): Promise<T> => {
  const reponse = await fetch(`${adresseApi}${chemin}`, {
    method: methode,
    headers: { Authorization: `Bearer ${jetons[utilisateur]}` },
  });
  if (!reponse.ok) throw new Error(`L'API a répondu ${reponse.status}`);
  return (await reponse.json()) as T;
};

export const listerCibles = (utilisateur: Utilisateur) =>
  appeler<LigneCible[]>(utilisateur, '/cibles');

export const detaillerCible = (utilisateur: Utilisateur, siren: string) =>
  appeler<DetailCible>(utilisateur, `/cibles/${siren}`);

export const enrichirCible = (utilisateur: Utilisateur, siren: string) =>
  appeler<DetailCible>(utilisateur, `/cibles/${siren}/enrichir`, 'POST');

export const recalculerCible = (utilisateur: Utilisateur, siren: string) =>
  appeler<unknown>(utilisateur, `/cibles/${siren}/recalculer`, 'POST');
