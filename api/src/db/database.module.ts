import { Global, Module } from '@nestjs/common';
import { drizzle } from 'drizzle-orm/node-postgres';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import type { PgDatabase, PgQueryResultHKT } from 'drizzle-orm/pg-core';
import { Pool } from 'pg';

export const DATABASE = 'DATABASE';
export type Database = PgDatabase<PgQueryResultHKT>;

@Global()
@Module({
  providers: [
    {
      provide: DATABASE,
      useFactory: async (): Promise<Database> => {
        const pool = new Pool({ connectionString: process.env.DATABASE_URL });
        const db = drizzle(pool);
        await migrate(db, { migrationsFolder: 'drizzle' });
        return db;
      },
    },
  ],
  exports: [DATABASE],
})
export class DatabaseModule {}
