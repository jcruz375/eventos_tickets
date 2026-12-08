import type {
  ISeatLockService,
  TSeatLockAcquireResult,
} from '@/modules/ticketing/application/ports/ISeatLockService.js';

export const SEAT_LOCK_KEY_PREFIX = 'lock:seat:';

export const SEAT_UNLOCK_LUA_SCRIPT = `
if redis.call("get", KEYS[1]) == ARGV[1] then
  return redis.call("del", KEYS[1])
else
  return 0
end
`.trim();

export function seatLockKey(seatId: string): string {
  return `${SEAT_LOCK_KEY_PREFIX}${seatId}`;
}

export interface IRedisSeatLockClient {
  set(
    key: string,
    value: string,
    secondsToken: 'EX',
    seconds: number,
    nxToken: 'NX',
  ): Promise<'OK' | null>;
  eval(script: string, numKeys: number, key: string, ownerToken: string): Promise<unknown>;
}

function normalizeSeatIds(seatIds: readonly string[]): string[] {
  return [...new Set(seatIds)].sort((a, b) => a.localeCompare(b));
}

export class RedisSeatLockService implements ISeatLockService {
  public constructor(private readonly redis: IRedisSeatLockClient) {}

  public async acquireSeats(
    seatIds: readonly string[],
    ownerToken: string,
    ttlSeconds: number,
  ): Promise<TSeatLockAcquireResult> {
    const orderedSeatIds = normalizeSeatIds(seatIds);
    if (orderedSeatIds.length === 0) {
      return { acquired: true, lockedSeatIds: [] };
    }

    const acquiredIds: string[] = [];
    for (const seatId of orderedSeatIds) {
      const result = await this.redis.set(seatLockKey(seatId), ownerToken, 'EX', ttlSeconds, 'NX');
      if (result !== 'OK') {
        await this.releaseSeats(acquiredIds, ownerToken);
        return { acquired: false, failedSeatId: seatId };
      }
      acquiredIds.push(seatId);
    }

    return { acquired: true, lockedSeatIds: acquiredIds };
  }

  public async releaseSeats(seatIds: readonly string[], ownerToken: string): Promise<void> {
    const orderedSeatIds = normalizeSeatIds(seatIds);
    for (const seatId of orderedSeatIds) {
      await this.redis.eval(SEAT_UNLOCK_LUA_SCRIPT, 1, seatLockKey(seatId), ownerToken);
    }
  }
}
