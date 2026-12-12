import { eq } from 'drizzle-orm';
import { cibles, calculs } from '../db/schema.js';
import type { Database } from '../db/database.module.js';
import { creerBaseDeTest } from '../test-utils/base-de-test.js';
import { ParametresService } from '../parametres/parametres.service.js';
import { CalculsService } from './calculs.service.js';
import { ImportService } from '../cibles/import.service.js';

describe('import, calculs et rejeu', () => {
  let db: Database;
  let parametres: ParametresService;
  let calculsService: CalculsService;
  let importService: ImportService;

  beforeEach(async () => {
    db = await creerBaseDeTest();
    parametres = new ParametresService(db);
    calculsService = new CalculsService(db, parametres);
    importService = new ImportService(db, calculsService);
    await parametres.initialiser();
    await importService.importerSiVide('data/cibles.csv');
  });

  it('importe les 5 cibles du brief avec des null pour les cellules vides', async () => {
    const lignes = await db.select().from(cibles);
    expect(lignes).toHaveLength(5);
    const delta = lignes.find((c) => c.siren === '444444444');
    expect(delta?.effectif).toBeNull();
    expect(delta?.resultatNet).toBeNull();
    expect(delta?.effectifOrigine).toBeNull();
    const alpha = lignes.find((c) => c.siren === '111111111');
    expect(alpha?.effectifOrigine).toBe('csv');
    expect(alpha?.effectifDate).toBeInstanceOf(Date);
  });

  it("n'importe pas une seconde fois si la table n'est pas vide", async () => {
    await importService.importerSiVide('data/cibles.csv');
    expect(await db.select().from(cibles)).toHaveLength(5);
    expect(await db.select().from(calculs)).toHaveLength(5);
  });

  it('stocke un premier calcul par cible après import', async () => {
    const stockes = await db.select().from(calculs);
    expect(stockes).toHaveLength(5);
    const delta = stockes.find((c) => c.siren === '444444444');
    expect(delta?.resultat.score).toBe(100);
    expect(delta?.resultat.completude).toBe(70);
    expect(delta?.entrees.effectif).toBeNull();
  });

  it('seed les paramètres avec les valeurs du brief', async () => {
    const charges = await parametres.charger();
    expect(charges.criteres.chiffre_affaires).toMatchObject({
      poids: 30,
      min: 500000,
      max: 2000000,
    });
    expect(charges.criteres.naf.prefixes).toEqual(['62', '63']);
    expect(charges.fiabilite).toEqual({ elevee: 80, moyenne: 50 });
  });

  it('rejouer un ancien calcul donne le même résultat après changement de poids', async () => {
    const [ancien] = await db
      .select()
      .from(calculs)
      .where(eq(calculs.siren, '111111111'));
    await parametres.modifier('region', { poids: 90 });
    const rejoue = await calculsService.rejouer(ancien.id);
    expect(rejoue).toEqual(ancien.resultat);
  });

  it('un nouveau calcul utilise les poids modifiés et garde une copie des paramètres', async () => {
    await parametres.modifier('region', { poids: 90 });
    const nouveau = await calculsService.calculer('333333333');
    expect(nouveau.parametres.criteres.region.poids).toBe(90);
    const ancien = (
      await db.select().from(calculs).where(eq(calculs.siren, '333333333'))
    ).find((c) => c.id !== nouveau.id);
    expect(ancien?.parametres.criteres.region.poids).toBe(15);
    expect(nouveau.resultat.score).not.toBe(ancien?.resultat.score);
  });

  it('refuse de rejouer un calcul inexistant', async () => {
    await expect(calculsService.rejouer(9999)).rejects.toThrow();
  });
});
