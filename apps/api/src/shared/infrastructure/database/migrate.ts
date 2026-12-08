import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import { env } from '@/shared/config/env.js';
import { createDb, createDbPool } from '@/shared/infrastructure/database/db.js';
import { triggerApiReload } from '@/shared/infrastructure/database/reloadTrigger.js';

const MIGRATIONS_FOLDER = resolve(import.meta.dirname, '../../../../drizzle');
const MIGRATION_ADVISORY_LOCK_ID = 73910428;

export async function runMigrations(databaseUrl: string): Promise<void> {
  const pool = createDbPool(databaseUrl);
  const lockClient = await pool.connect();

  try {
    await lockClient.query('SELECT pg_advisory_lock($1)', [MIGRATION_ADVISORY_LOCK_ID]);
    await migrate(createDb(pool), { migrationsFolder: MIGRATIONS_FOLDER });
  } finally {
    try {
      await lockClient.query('SELECT pg_advisory_unlock($1)', [MIGRATION_ADVISORY_LOCK_ID]);
    } catch {
      // Lock is released automatically when the session closes.
    }
    lockClient.release();
    await pool.end();
  }
}

const isCli =
  process.argv[1] !== undefined && fileURLToPath(import.meta.url) === resolve(process.argv[1]);

if (isCli) {
  runMigrations(env.DATABASE_URL)
    .then(async (): Promise<void> => {
      process.stdout.write('Migrations applied.\n');
      const reloadResult = await triggerApiReload(env.API_PORT);
      if (reloadResult.reloaded) {
        process.stdout.write('Running API reloaded without container restart.\n');
      }
    })
    .catch((error: unknown): void => {
      process.stderr.write(`Migration failed: ${String(error)}\n`);
      process.exit(1);
    });
}
