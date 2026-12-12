import { PGlite } from '@electric-sql/pglite';
import { drizzle } from 'drizzle-orm/pglite';
import { migrate } from 'drizzle-orm/pglite/migrator';
import type { Database } from '../db/database.module.js';

export const creerBaseDeTest = async (): Promise<Database> => {
  const db = drizzle(new PGlite());
  await migrate(db, { migrationsFolder: 'drizzle' });
  return db;
};
