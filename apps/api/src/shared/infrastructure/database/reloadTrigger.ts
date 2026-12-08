import { utimesSync } from 'node:fs';
import { resolve } from 'node:path';

const SERVER_ENTRY_PATH = resolve(import.meta.dirname, '../../../server.ts');
const HEALTH_REQUEST_TIMEOUT_MS = 1000;
const RELOAD_POLL_INTERVAL_MS = 250;
const RELOAD_TIMEOUT_MS = 10000;

interface IHealthPayload {
  status?: string;
  startedAt?: string;
}

export interface IReloadApiResult {
  triggered: boolean;
  reloaded: boolean;
  apiReachable: boolean;
}

export function touchServerReloadTrigger(targetPath: string = SERVER_ENTRY_PATH): void {
  const now = new Date();
  utimesSync(targetPath, now, now);
}

async function fetchHealth(baseUrl: string): Promise<IHealthPayload | null> {
  try {
    const response = await fetch(`${baseUrl}/health`, {
      signal: AbortSignal.timeout(HEALTH_REQUEST_TIMEOUT_MS),
    });
    if (!response.ok) {
      return null;
    }
    return (await response.json()) as IHealthPayload;
  } catch {
    return null;
  }
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolvePromise) => {
    setTimeout(resolvePromise, ms);
  });
}

export async function triggerApiReload(
  apiPort: number,
  targetPath: string = SERVER_ENTRY_PATH,
): Promise<IReloadApiResult> {
  const baseUrl = `http://127.0.0.1:${apiPort}`;
  const before = await fetchHealth(baseUrl);

  touchServerReloadTrigger(targetPath);

  if (!before) {
    return {
      triggered: true,
      reloaded: false,
      apiReachable: false,
    };
  }

  const deadline = Date.now() + RELOAD_TIMEOUT_MS;
  while (Date.now() < deadline) {
    await sleep(RELOAD_POLL_INTERVAL_MS);
    const current = await fetchHealth(baseUrl);
    if (current && current.startedAt && current.startedAt !== before.startedAt) {
      return {
        triggered: true,
        reloaded: true,
        apiReachable: true,
      };
    }
  }

  return {
    triggered: true,
    reloaded: false,
    apiReachable: true,
  };
}
