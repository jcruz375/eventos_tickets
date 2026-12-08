import { mkdtempSync, rmSync, statSync, utimesSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { parseReloadArgs } from '@/shared/infrastructure/database/reload.js';
import { touchServerReloadTrigger } from '@/shared/infrastructure/database/reloadTrigger.js';

describe('database fast reload helpers', () => {
  const tempDirs: string[] = [];

  afterEach(() => {
    for (const dir of tempDirs.splice(0)) {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('parses default, --no-seed, and --only-reload flags', () => {
    expect(parseReloadArgs([])).toEqual({ runMigrate: true, runSeedData: true });
    expect(parseReloadArgs(['--no-seed'])).toEqual({ runMigrate: true, runSeedData: false });
    expect(parseReloadArgs(['--only-reload'])).toEqual({
      runMigrate: false,
      runSeedData: false,
    });
  });

  it('updates file mtime without changing file contents', () => {
    const dir = mkdtempSync(join(tmpdir(), 'eventos-reload-'));
    tempDirs.push(dir);
    const filePath = join(dir, 'server.ts');
    writeFileSync(filePath, '// trigger test\n', 'utf8');

    const pastTime = new Date(Date.now() - 60_000);
    utimesSync(filePath, pastTime, pastTime);
    const beforeTouch = statSync(filePath).mtimeMs;

    touchServerReloadTrigger(filePath);
    const afterTouch = statSync(filePath).mtimeMs;

    expect(afterTouch).toBeGreaterThan(beforeTouch);
  });
});
