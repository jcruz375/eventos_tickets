import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { env } from '@/shared/config/env.js';
import { runMigrations } from '@/shared/infrastructure/database/migrate.js';
import { triggerApiReload } from '@/shared/infrastructure/database/reloadTrigger.js';
import { runSeed } from '@/shared/infrastructure/database/seed.js';

export interface IReloadOptions {
  runMigrate: boolean;
  runSeedData: boolean;
}

export function parseReloadArgs(argv: readonly string[]): IReloadOptions {
  const isOnlyReload = argv.includes('--only-reload');
  const isNoSeed = argv.includes('--no-seed');

  return {
    runMigrate: !isOnlyReload,
    runSeedData: !isOnlyReload && !isNoSeed,
  };
}

export async function runFastReload(options: IReloadOptions): Promise<void> {
  if (options.runMigrate) {
    await runMigrations(env.DATABASE_URL);
    process.stdout.write('Migrations applied.\n');
  }

  if (options.runSeedData) {
    await runSeed(env.DATABASE_URL);
    process.stdout.write('Seed applied.\n');
  }

  const reloadResult = await triggerApiReload(env.API_PORT);
  if (reloadResult.reloaded) {
    process.stdout.write('API reloaded without container restart.\n');
    return;
  }

  if (reloadResult.apiReachable) {
    process.stdout.write(
      'Reload trigger sent, but API did not report a new start timestamp within timeout.\n',
    );
    return;
  }

  process.stdout.write(
    `Reload trigger sent (API is not listening on port ${String(env.API_PORT)}).\n`,
  );
}

const isCli =
  process.argv[1] !== undefined && fileURLToPath(import.meta.url) === resolve(process.argv[1]);

if (isCli) {
  const options = parseReloadArgs(process.argv.slice(2));

  runFastReload(options).catch((error: unknown): void => {
    process.stderr.write(`Fast reload failed: ${String(error)}\n`);
    process.exit(1);
  });
}
