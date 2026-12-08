import { describe, expect, it } from 'vitest';
import {
  RedisSeatLockService,
  SEAT_UNLOCK_LUA_SCRIPT,
  seatLockKey,
  type IRedisSeatLockClient,
} from './RedisSeatLockService.js';

class FakeRedisSeatLockClient implements IRedisSeatLockClient {
  public readonly entries = new Map<string, { value: string; ttlSeconds: number }>();
  public readonly evalCalls: Array<{ script: string; key: string; ownerToken: string }> = [];

  public async set(
    key: string,
    value: string,
    secondsToken: 'EX',
    seconds: number,
    nxToken: 'NX',
  ): Promise<'OK' | null> {
    void secondsToken;
    void nxToken;
    if (this.entries.has(key)) {
      return null;
    }
    this.entries.set(key, { value, ttlSeconds: seconds });
    return 'OK';
  }

  public async eval(
    script: string,
    numKeys: number,
    key: string,
    ownerToken: string,
  ): Promise<number> {
    void numKeys;
    this.evalCalls.push({ script, key, ownerToken });
    const current = this.entries.get(key);
    if (current && current.value === ownerToken) {
      this.entries.delete(key);
      return 1;
    }
    return 0;
  }
}

describe('RedisSeatLockService', () => {
  it('acquires seats in deterministic sorted order with EX TTL', async () => {
    const redis = new FakeRedisSeatLockClient();
    const service = new RedisSeatLockService(redis);

    const result = await service.acquireSeats(['seat-b', 'seat-a', 'seat-b'], 'order-1', 600);

    expect(result).toEqual({
      acquired: true,
      lockedSeatIds: ['seat-a', 'seat-b'],
    });
    expect(redis.entries.get(seatLockKey('seat-a'))).toEqual({
      value: 'order-1',
      ttlSeconds: 600,
    });
    expect(redis.entries.get(seatLockKey('seat-b'))).toEqual({
      value: 'order-1',
      ttlSeconds: 600,
    });
  });

  it('rolls back partial locks via Lua when a later seat is already locked', async () => {
    const redis = new FakeRedisSeatLockClient();
    redis.entries.set(seatLockKey('seat-b'), { value: 'other-order', ttlSeconds: 600 });
    const service = new RedisSeatLockService(redis);

    const result = await service.acquireSeats(['seat-a', 'seat-b', 'seat-c'], 'order-1', 600);

    expect(result).toEqual({
      acquired: false,
      failedSeatId: 'seat-b',
    });
    expect(redis.entries.has(seatLockKey('seat-a'))).toBe(false);
    expect(redis.entries.get(seatLockKey('seat-b'))?.value).toBe('other-order');
    expect(redis.evalCalls).toEqual([
      {
        script: SEAT_UNLOCK_LUA_SCRIPT,
        key: seatLockKey('seat-a'),
        ownerToken: 'order-1',
      },
    ]);
  });

  it('only deletes locks owned by the matching token during releaseSeats', async () => {
    const redis = new FakeRedisSeatLockClient();
    redis.entries.set(seatLockKey('seat-a'), { value: 'order-1', ttlSeconds: 600 });
    redis.entries.set(seatLockKey('seat-b'), { value: 'order-2', ttlSeconds: 600 });
    const service = new RedisSeatLockService(redis);

    await service.releaseSeats(['seat-a', 'seat-b'], 'order-1');

    expect(redis.entries.has(seatLockKey('seat-a'))).toBe(false);
    expect(redis.entries.get(seatLockKey('seat-b'))?.value).toBe('order-2');
  });
});
