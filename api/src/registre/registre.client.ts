import { Injectable } from '@nestjs/common';
import type { DonneesRegistre } from './donnees-registre.js';

@Injectable()
export class RegistreClient {
  async chercher(
    siren: string,
    forcerPanne: boolean,
  ): Promise<DonneesRegistre | null> {
    const base =
      process.env.REGISTRE_URL ?? `http://127.0.0.1:${process.env.PORT ?? 3001}`;
    const delai = Number(process.env.REGISTRE_TIMEOUT_MS ?? 2000);
    const requete = forcerPanne ? '?panne=true' : '';
    const reponse = await fetch(`${base}/registre/${siren}${requete}`, {
      signal: AbortSignal.timeout(delai),
    });
    if (reponse.status === 404) return null;
    if (!reponse.ok) throw new Error(`Registre indisponible (${reponse.status})`);
    return (await reponse.json()) as DonneesRegistre;
  }
}
