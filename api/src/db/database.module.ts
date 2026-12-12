import { Global, Module } from '@nestjs/common';
import { drizzle, NodePgDatabase } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';

export const DATABASE = 'DATABASE';
export type Database = NodePgDatabase;

@Global()
@Module({
  providers: [
    {
      provide: DATABASE,
      useFactory: (): Database => {
        const pool = new Pool({ connectionString: process.env.DATABASE_URL });
        return drizzle(pool);
      },
    },
  ],
  exports: [DATABASE],
})
export class DatabaseModule {}
