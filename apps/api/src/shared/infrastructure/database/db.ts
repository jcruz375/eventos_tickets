import { drizzle, type NodePgDatabase } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';

export type TDrizzleDb = NodePgDatabase<Record<string, never>>;

export function createDbPool(databaseUrl: string): Pool {
  return new Pool({ connectionString: databaseUrl });
}

export function createDb(pool: Pool): TDrizzleDb {
  return drizzle(pool);
}
