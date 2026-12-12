import { Test } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from './../src/app.module.js';
import { DATABASE, type Database } from './../src/db/database.module.js';
import { calculs } from './../src/db/schema.js';
import { creerBaseDeTest } from './../src/test-utils/base-de-test.js';

const horus = { Authorization: 'Bearer token-horus' };
const strong = { Authorization: 'Bearer token-strong' };
const cibleHorus = '111111111';
const cibleStrong = '222222222';

describe('Permissions par entité (e2e)', () => {
  let app: INestApplication<App>;
  let db: Database;

  beforeEach(async () => {
    db = await creerBaseDeTest();
    const moduleFixture = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(DATABASE)
      .useValue(db)
      .compile();
    app = moduleFixture.createNestApplication();
    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  const nombreDeCalculs = async () => (await db.select().from(calculs)).length;

  it('sans jeton : 401', () =>
    request(app.getHttpServer()).get(`/cibles/${cibleHorus}`).expect(401));

  it('avec un mauvais jeton : 401', () =>
    request(app.getHttpServer())
      .get(`/cibles/${cibleHorus}`)
      .set({ Authorization: 'Bearer nimporte-quoi' })
      .expect(401));

  it('une cible de son entité se lit : 200', async () => {
    const reponse = await request(app.getHttpServer())
      .get(`/cibles/${cibleHorus}`)
      .set(horus)
      .expect(200);
    expect(reponse.body.nom).toBe('Alpha Logiciels');
  });

  it("Horus lit une cible de Strong : 403", () =>
    request(app.getHttpServer())
      .get(`/cibles/${cibleStrong}`)
      .set(horus)
      .expect(403));

  it('Strong lit une cible de Horus : 403', () =>
    request(app.getHttpServer())
      .get(`/cibles/${cibleHorus}`)
      .set(strong)
      .expect(403));

  it("Horus recalcule une cible de Strong : 403 et rien n'est stocké", async () => {
    const avant = await nombreDeCalculs();
    await request(app.getHttpServer())
      .post(`/cibles/${cibleStrong}/recalculer`)
      .set(horus)
      .expect(403);
    expect(await nombreDeCalculs()).toBe(avant);
  });

  it('une cible de son entité se recalcule : un nouveau calcul est stocké', async () => {
    const avant = await nombreDeCalculs();
    await request(app.getHttpServer())
      .post(`/cibles/${cibleHorus}/recalculer`)
      .set(horus)
      .expect(201);
    expect(await nombreDeCalculs()).toBe(avant + 1);
  });

  it('une cible inconnue : 404', () =>
    request(app.getHttpServer()).get('/cibles/999999999').set(horus).expect(404));

  it('la route de santé reste publique', () =>
    request(app.getHttpServer()).get('/health').expect(200));
});
