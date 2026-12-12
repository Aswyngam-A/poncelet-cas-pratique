import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { Test } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from './../src/app.module.js';
import { DATABASE } from './../src/db/database.module.js';
import { configurerSwagger } from './../src/swagger.js';
import { creerBaseDeTest } from './../src/test-utils/base-de-test.js';

const horus = { Authorization: 'Bearer token-horus' };
const strong = { Authorization: 'Bearer token-strong' };

describe('API : liste, détail, paramètres, rejeu, Swagger (e2e)', () => {
  let app: INestApplication<App>;

  beforeEach(async () => {
    const moduleFixture = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(DATABASE)
      .useValue(await creerBaseDeTest())
      .compile();
    app = moduleFixture.createNestApplication();
    configurerSwagger(app);
    await app.listen(0);
    const { port } = (app.getHttpServer() as Server).address() as AddressInfo;
    process.env.REGISTRE_URL = `http://127.0.0.1:${port}`;
  });

  afterEach(async () => {
    delete process.env.REGISTRE_URL;
    await app.close();
  });

  const http = () => request(app.getHttpServer());

  describe('GET /cibles', () => {
    it('sans jeton : 401', () => http().get('/cibles').expect(401));

    it("liste les cibles de l'entité, triées par score puis complétude", async () => {
      const { body } = await http().get('/cibles').set(horus).expect(200);
      expect(body.map((c: { nom: string }) => c.nom)).toEqual([
        'Alpha Logiciels',
        'Delta Info',
        'Gamma Data',
      ]);
    });

    it('chaque ligne porte score, complétude, fourchette, fiabilité et texte', async () => {
      const { body } = await http().get('/cibles').set(horus).expect(200);
      const delta = body.find((c: { siren: string }) => c.siren === '444444444');
      expect(delta).toMatchObject({
        score: 100,
        completude: 70,
        scoreMin: 70,
        scoreMax: 100,
        fiabilite: 'moyenne',
        texte: '100 % calculé sur 70 % des critères',
        entite: 'Horus',
      });
    });

    it("ne montre jamais les cibles d'une autre entité", async () => {
      const { body } = await http().get('/cibles').set(strong).expect(200);
      expect(body.map((c: { nom: string }) => c.nom)).toEqual([
        'Epsilon Web',
        'Beta Conseil',
      ]);
    });

    it('affiche le dernier calcul stocké après un enrichissement', async () => {
      await http().post('/cibles/444444444/enrichir').set(horus).expect(200);
      const { body } = await http().get('/cibles').set(horus);
      const delta = body.find((c: { siren: string }) => c.siren === '444444444');
      expect(delta.completude).toBe(100);
    });

    it("changer un poids ne change pas la liste tant que la cible n'est pas recalculée", async () => {
      const gamma = (liste: { siren: string }[]) =>
        liste.find((c) => c.siren === '333333333');
      await http().patch('/parametres/region').set(horus).send({ poids: 90 }).expect(200);
      const avant = (await http().get('/cibles').set(horus)).body;
      expect(gamma(avant)).toMatchObject({ score: 25 });
      await http().post('/cibles/333333333/recalculer').set(horus).expect(201);
      const apres = (await http().get('/cibles').set(horus)).body;
      expect((gamma(apres) as unknown as { score: number }).score).toBeCloseTo((25 / 175) * 100);
    });
  });

  describe('GET /cibles/:siren', () => {
    it('détaille chaque critère : statut, valeur, origine et date', async () => {
      const { body } = await http().get('/cibles/444444444').set(horus).expect(200);
      const parCritere = Object.fromEntries(
        body.criteres.map((c: { critere: string }) => [c.critere, c]),
      );
      expect(Object.keys(parCritere)).toEqual([
        'chiffre_affaires',
        'effectif',
        'naf',
        'region',
        'resultat_net',
      ]);
      expect(parCritere.chiffre_affaires).toMatchObject({
        statut: 'correspond',
        valeur: 800000,
        origine: 'csv',
        poids: 30,
      });
      expect(parCritere.effectif).toMatchObject({
        statut: 'inconnu',
        valeur: null,
        origine: null,
        date: null,
      });
      expect(body.resultat.texte).toBe('100 % calculé sur 70 % des critères');
      expect(body.resultat.criteres).toBeUndefined();
    });

    it("montre l'origine registre et la date après enrichissement", async () => {
      await http().post('/cibles/444444444/enrichir').set(horus).expect(200);
      const { body } = await http().get('/cibles/444444444').set(horus);
      const effectif = body.criteres.find(
        (c: { critere: string }) => c.critere === 'effectif',
      );
      expect(effectif).toMatchObject({
        statut: 'correspond',
        valeur: 15,
        origine: 'registre',
      });
      expect(effectif.date).not.toBeNull();
    });

    it("montre indisponible quand le registre est en panne", async () => {
      await http().post('/cibles/444444444/enrichir?panne=true').set(horus).expect(200);
      const { body } = await http().get('/cibles/444444444').set(horus);
      const effectif = body.criteres.find(
        (c: { critere: string }) => c.critere === 'effectif',
      );
      expect(effectif.statut).toBe('indisponible');
      expect(body.resultat.incompletPour).toBe('source_indisponible');
    });
  });

  describe('PATCH /parametres/:critere', () => {
    it('modifie un poids et renvoie les paramètres', async () => {
      const { body } = await http()
        .patch('/parametres/region')
        .set(horus)
        .send({ poids: 40 })
        .expect(200);
      expect(body.criteres.region.poids).toBe(40);
      expect(body.criteres.naf.poids).toBe(25);
    });

    it('modifie un seuil, y compris la fiabilité', async () => {
      const { body } = await http()
        .patch('/parametres/fiabilite_elevee')
        .set(horus)
        .send({ min: 90 })
        .expect(200);
      expect(body.fiabilite.elevee).toBe(90);
    });

    it('critère inconnu : 404', () =>
      http().patch('/parametres/couleur').set(horus).send({ poids: 1 }).expect(404));

    it('valeur invalide : 400', async () => {
      await http().patch('/parametres/region').set(horus).send({ poids: -5 }).expect(400);
      await http().patch('/parametres/region').set(horus).send({ poids: 'beaucoup' }).expect(400);
      await http().patch('/parametres/region').set(horus).send({ inconnu: 1 }).expect(400);
    });

    it('corps vide : 400', () =>
      http().patch('/parametres/region').set(horus).send({}).expect(400));

    it('sans jeton : 401', () =>
      http().patch('/parametres/region').send({ poids: 1 }).expect(401));
  });

  describe('GET /calculs/:id/rejouer', () => {
    const premierCalcul = async (siren: string, entete: Record<string, string>) => {
      const { body } = await http().post(`/cibles/${siren}/recalculer`).set(entete);
      return body as { id: number; resultat: unknown };
    };

    it('renvoie le résultat de départ même après un changement de poids', async () => {
      const calcul = await premierCalcul('111111111', horus);
      await http().patch('/parametres/region').set(horus).send({ poids: 90 }).expect(200);
      const { body } = await http()
        .get(`/calculs/${calcul.id}/rejouer`)
        .set(horus)
        .expect(200);
      expect(body).toEqual(JSON.parse(JSON.stringify(calcul.resultat)));
    });

    it("calcul d'une autre entité : 403", async () => {
      const calcul = await premierCalcul('222222222', strong);
      await http().get(`/calculs/${calcul.id}/rejouer`).set(horus).expect(403);
    });

    it('calcul inconnu : 404', () =>
      http().get('/calculs/99999/rejouer').set(horus).expect(404));

    it('sans jeton : 401', () => http().get('/calculs/1/rejouer').expect(401));
  });

  describe('Swagger', () => {
    it('documente toutes les routes sur /docs', async () => {
      await http().get('/docs').expect(200);
      const { body } = await http().get('/docs-json').expect(200);
      const routes = Object.entries(body.paths).flatMap(([chemin, methodes]) =>
        Object.keys(methodes as object).map((m) => `${m.toUpperCase()} ${chemin}`),
      );
      expect(routes).toEqual(
        expect.arrayContaining([
          'GET /cibles',
          'GET /cibles/{siren}',
          'POST /cibles/{siren}/enrichir',
          'POST /cibles/{siren}/recalculer',
          'PATCH /parametres/{critere}',
          'GET /calculs/{id}/rejouer',
          'GET /registre/{siren}',
        ]),
      );
    });
  });
});
