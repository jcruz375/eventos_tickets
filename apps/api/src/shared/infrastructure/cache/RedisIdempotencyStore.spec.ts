import { describe, expect, it } from 'vitest';
import {
  idempotencyRedisKey,
  RedisIdempotencyStore,
  type IRedisIdempotencyClient,
} from './RedisIdempotencyStore.js';

class FakeRedisIdempotencyClient implements IRedisIdempotencyClient {
  public readonly store = new Map<string, string>();

  public async get(key: string): Promise<string | null> {
    return this.store.get(key) ?? null;
  }

  public async set(
    key: string,
    value: string,
    secondsToken: 'EX',
    seconds: number,
    nxToken?: 'NX',
  ): Promise<'OK' | null> {
    void secondsToken;
    void seconds;
    if (nxToken === 'NX' && this.store.has(key)) {
      return null;
    }
    this.store.set(key, value);
    return 'OK';
  }

  public async del(key: string): Promise<number> {
    return this.store.delete(key) ? 1 : 0;
  }
}

describe('RedisIdempotencyStore', () => {
  it('acquires, completes, and replays cached response for matching payload hash', async () => {
    const redis = new FakeRedisIdempotencyClient();
    const store = new RedisIdempotencyStore(redis);

    const first = await store.acquire<{ id: string }>('reserve:u1', 'key-1', 'hash-a');
    expect(first).toEqual({ status: 'ACQUIRED' });
    expect(redis.store.has(idempotencyRedisKey('reserve:u1', 'key-1'))).toBe(true);

    const inFlight = await store.acquire<{ id: string }>('reserve:u1', 'key-1', 'hash-a');
    expect(inFlight).toEqual({ status: 'CONFLICT_IN_PROGRESS' });

    await store.complete('reserve:u1', 'key-1', 'hash-a', { id: 'order-1' });

    const replay = await store.acquire<{ id: string }>('reserve:u1', 'key-1', 'hash-a');
    expect(replay).toEqual({ status: 'REPLAY', response: { id: 'order-1' } });

    const mismatch = await store.acquire<{ id: string }>('reserve:u1', 'key-1', 'hash-b');
    expect(mismatch).toEqual({ status: 'CONFLICT_PAYLOAD' });
  });

  it('releases key so failed requests can be retried', async () => {
    const redis = new FakeRedisIdempotencyClient();
    const store = new RedisIdempotencyStore(redis);

    await store.acquire('reserve:u1', 'key-2', 'hash-a');
    await store.release('reserve:u1', 'key-2');

    const retry = await store.acquire('reserve:u1', 'key-2', 'hash-a');
    expect(retry).toEqual({ status: 'ACQUIRED' });
  });
});
