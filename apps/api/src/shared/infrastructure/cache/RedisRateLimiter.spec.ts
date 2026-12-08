import { describe, expect, it } from 'vitest';
import type { IClock } from '@/shared/application/IClock.js';
import {
  rateLimitRedisKey,
  RedisRateLimiter,
  SLIDING_WINDOW_RATE_LIMIT_LUA,
  type IRedisRateLimiterClient,
} from './RedisRateLimiter.js';

class FakeClock implements IClock {
  public current = new Date('2026-06-01T12:00:00.000Z');
  public now(): Date {
    return this.current;
  }
}

class FakeRedisRateLimiterClient implements IRedisRateLimiterClient {
  public readonly entries = new Map<string, number[]>();
  public lastScript = '';

  public async eval(
    script: string,
    numKeys: number,
    key: string,
    nowMsStr: string,
    windowMsStr: string,
    limitStr: string,
  ): Promise<number[]> {
    void numKeys;
    this.lastScript = script;
    const nowMs = Number(nowMsStr);
    const windowMs = Number(windowMsStr);
    const limit = Number(limitStr);

    const active = (this.entries.get(key) ?? []).filter((ts) => ts > nowMs - windowMs);
    if (active.length >= limit) {
      this.entries.set(key, active);
      return [0, active.length, active[0] ?? nowMs];
    }
    active.push(nowMs);
    this.entries.set(key, active);
    return [1, active.length, nowMs];
  }
}

describe('RedisRateLimiter', () => {
  it('allows requests within the window and blocks when limit is reached', async () => {
    const clock = new FakeClock();
    const redis = new FakeRedisRateLimiterClient();
    const limiter = new RedisRateLimiter(redis, clock);

    const r1 = await limiter.consume('reserve', 'user-1', 2, 60);
    const r2 = await limiter.consume('reserve', 'user-1', 2, 60);
    const r3 = await limiter.consume('reserve', 'user-1', 2, 60);

    expect(r1).toEqual({ allowed: true, remaining: 1, limit: 2, retryAfterSeconds: 0 });
    expect(r2).toEqual({ allowed: true, remaining: 0, limit: 2, retryAfterSeconds: 0 });
    expect(r3).toEqual({ allowed: false, remaining: 0, limit: 2, retryAfterSeconds: 60 });
    expect(redis.lastScript).toBe(SLIDING_WINDOW_RATE_LIMIT_LUA);
    expect(redis.entries.has(rateLimitRedisKey('reserve', 'user-1'))).toBe(true);

    clock.current = new Date('2026-06-01T12:01:01.000Z');
    const r4 = await limiter.consume('reserve', 'user-1', 2, 60);
    expect(r4.allowed).toBe(true);
  });
});
