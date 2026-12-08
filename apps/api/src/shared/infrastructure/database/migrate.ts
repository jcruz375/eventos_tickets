import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import { env } from '@/shared/config/env.js';
import { createDb, createDbPool } from '@/shared/infrastructure/database/db.js';

const MIGRATIONS_FOLDER = resolve(import.meta.dirname, '../../../../drizzle');

export async function runMigrations(databaseUrl: string): Promise<void> {
  const pool = createDbPool(databaseUrl);
  try {
    await migrate(createDb(pool), { migrationsFolder: MIGRATIONS_FOLDER });
  } finally {
    await pool.end();
  }
}

const isCli =
  process.argv[1] !== undefined && fileURLToPath(import.meta.url) === resolve(process.argv[1]);

if (isCli) {
  runMigrations(env.DATABASE_URL)
    .then((): void => {
      process.stdout.write('Migrations applied.\n');
    })
    .catch((error: unknown): void => {
      process.stderr.write(`Migration failed: ${String(error)}\n`);
      process.exit(1);
    });
}
