import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { Test } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from './../src/app.module.js';
import { DATABASE } from './../src/db/database.module.js';
import { creerBaseDeTest } from './../src/test-utils/base-de-test.js';

const horus = { Authorization: 'Bearer token-horus' };
const alpha = '111111111';
const delta = '444444444';
const beta = '222222222';

describe('Registre et enrichissement (e2e)', () => {
  let app: INestApplication<App>;
  let serveurMuet: Server | undefined;

  beforeEach(async () => {
    const moduleFixture = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(DATABASE)
      .useValue(await creerBaseDeTest())
      .compile();
    app = moduleFixture.createNestApplication();
    await app.listen(0);
    const { port } = (app.getHttpServer() as Server).address() as AddressInfo;
    process.env.REGISTRE_URL = `http://127.0.0.1:${port}`;
  });

  afterEach(async () => {
    delete process.env.REGISTRE_URL;
    delete process.env.REGISTRE_TAUX_PANNE;
    delete process.env.REGISTRE_TIMEOUT_MS;
    serveurMuet?.closeAllConnections();
    serveurMuet?.close();
    serveurMuet = undefined;
    await app.close();
  });

  const enrichir = (siren: string, requete = '') =>
    request(app.getHttpServer())
      .post(`/cibles/${siren}/enrichir${requete}`)
      .set(horus);

  const lire = async (siren: string) =>
    (await request(app.getHttpServer()).get(`/cibles/${siren}`).set(horus)).body;

  describe('GET /registre/:siren', () => {
    it("renvoie l'effectif et le résultat net", async () => {
      const reponse = await request(app.getHttpServer())
        .get(`/registre/${delta}`)
        .expect(200);
      expect(reponse.body).toEqual({ effectif: 15, resultatNet: 42000 });
    });

    it('tombe en panne avec ?panne=true : 503', () =>
      request(app.getHttpServer()).get(`/registre/${delta}?panne=true`).expect(503));

    it('tombe en panne au taux REGISTRE_TAUX_PANNE', () => {
      process.env.REGISTRE_TAUX_PANNE = '1';
      return request(app.getHttpServer()).get(`/registre/${delta}`).expect(503);
    });

    it('siren inconnu du registre : 404', () =>
      request(app.getHttpServer()).get('/registre/999999999').expect(404));
  });

  describe('POST /cibles/:siren/enrichir', () => {
    it('remplit les valeurs vides avec origine registre et date, puis stocke un calcul', async () => {
      const reponse = await enrichir(delta).expect(200);
      expect(reponse.body.resultat.completude).toBe(100);
      const cible = await lire(delta);
      expect(cible.effectif).toBe(15);
      expect(cible.resultatNet).toBe(42000);
      expect(cible.effectifOrigine).toBe('registre');
      expect(cible.resultatNetOrigine).toBe('registre');
      expect(cible.effectifDate).not.toBeNull();
      expect(cible.statutRegistre).toBe('ok');
    });

    it('ne remplace jamais une valeur déjà connue', async () => {
      await enrichir(alpha).expect(200);
      const cible = await lire(alpha);
      expect(cible.effectif).toBe(12);
      expect(cible.effectifOrigine).toBe('csv');
      expect(cible.resultatNet).toBe(85000);
    });

    it('ne remplit que ce qui est vide (Beta a déjà son effectif)', async () => {
      await request(app.getHttpServer())
        .post(`/cibles/${beta}/enrichir`)
        .set({ Authorization: 'Bearer token-strong' })
        .expect(200);
      const cible = (
        await request(app.getHttpServer())
          .get(`/cibles/${beta}`)
          .set({ Authorization: 'Bearer token-strong' })
      ).body;
      expect(cible.effectif).toBe(8);
      expect(cible.effectifOrigine).toBe('csv');
      expect(cible.resultatNetOrigine).toBe('registre');
    });

    it('registre en panne : 200, critères indisponibles, valeurs inchangées', async () => {
      const reponse = await enrichir(delta, '?panne=true').expect(200);
      const statuts = Object.fromEntries(
        reponse.body.resultat.criteres.map(
          (c: { critere: string; statut: string }) => [c.critere, c.statut],
        ),
      );
      expect(statuts.effectif).toBe('indisponible');
      expect(statuts.resultat_net).toBe('indisponible');
      expect(statuts.naf).toBe('correspond');
      expect(reponse.body.resultat.incompletPour).toBe('source_indisponible');
      expect(reponse.body.resultat.score).toBe(100);
      expect(reponse.body.resultat.completude).toBe(70);
      const cible = await lire(delta);
      expect(cible.effectif).toBeNull();
      expect(cible.statutRegistre).toBe('indisponible');
    });

    it('registre en panne au taux configuré : le reste de l\'application fonctionne', async () => {
      process.env.REGISTRE_TAUX_PANNE = '1';
      await enrichir(delta).expect(200);
      await request(app.getHttpServer()).get(`/cibles/${alpha}`).set(horus).expect(200);
      await request(app.getHttpServer())
        .post(`/cibles/${alpha}/recalculer`)
        .set(horus)
        .expect(201);
    });

    it('registre injoignable : 200, critères indisponibles', async () => {
      process.env.REGISTRE_URL = 'http://127.0.0.1:1';
      const reponse = await enrichir(delta).expect(200);
      expect(reponse.body.resultat.incompletPour).toBe('source_indisponible');
    });

    it('registre trop lent : coupé par le délai, 200 et indisponible', async () => {
      serveurMuet = createServer(() => undefined);
      await new Promise<void>((ok) => serveurMuet?.listen(0, '127.0.0.1', ok));
      const { port } = serveurMuet.address() as AddressInfo;
      process.env.REGISTRE_URL = `http://127.0.0.1:${port}`;
      process.env.REGISTRE_TIMEOUT_MS = '200';
      const reponse = await enrichir(delta).expect(200);
      expect(reponse.body.resultat.incompletPour).toBe('source_indisponible');
    });

    it('après une panne, un nouvel essai réussi remet la cible à jour', async () => {
      await enrichir(delta, '?panne=true').expect(200);
      const reponse = await enrichir(delta).expect(200);
      expect(reponse.body.resultat.incompletPour).toBeUndefined();
      expect((await lire(delta)).statutRegistre).toBe('ok');
    });

    it('cible inconnue du registre : 200, rien de rempli, critères inconnus', async () => {
      await enrichir('555555555').expect(403);
      const reponse = await request(app.getHttpServer())
        .post('/cibles/555555555/enrichir')
        .set({ Authorization: 'Bearer token-strong' })
        .expect(200);
      expect(reponse.body.resultat.incompletPour).toBeUndefined();
    });

    it("cible d'une autre entité : 403", () => enrichir('222222222').expect(403));

    it('sans jeton : 401', () =>
      request(app.getHttpServer()).post(`/cibles/${delta}/enrichir`).expect(401));
  });
});
