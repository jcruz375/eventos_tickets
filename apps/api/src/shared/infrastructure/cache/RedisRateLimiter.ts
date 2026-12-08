import { randomUUID } from 'node:crypto';
import type { IClock } from '@/shared/application/IClock.js';
import type { IRateLimitResult, IRateLimiter } from '@/shared/application/IRateLimiter.js';
import { SystemClock } from '@/shared/infrastructure/clock/SystemClock.js';

export const RATE_LIMIT_KEY_PREFIX = 'rl:';

export function rateLimitRedisKey(policy: string, identifier: string): string {
  return `${RATE_LIMIT_KEY_PREFIX}${policy}:${identifier}`;
}

export const SLIDING_WINDOW_RATE_LIMIT_LUA = `
local key = KEYS[1]
local nowMs = tonumber(ARGV[1])
local windowMs = tonumber(ARGV[2])
local limit = tonumber(ARGV[3])
local member = ARGV[4]

redis.call("ZREMRANGEBYSCORE", key, 0, nowMs - windowMs)
local currentCount = redis.call("ZCARD", key)

if currentCount >= limit then
  local oldest = redis.call("ZRANGE", key, 0, 0, "WITHSCORES")
  local oldestScore = tonumber(oldest[2]) or nowMs
  return {0, currentCount, oldestScore}
end

redis.call("ZADD", key, nowMs, member)
redis.call("PEXPIRE", key, windowMs)
return {1, currentCount + 1, nowMs}
`.trim();

export interface IRedisRateLimiterClient {
  eval(
    script: string,
    numKeys: number,
    key: string,
    nowMs: string,
    windowMs: string,
    limit: string,
    member: string,
  ): Promise<unknown>;
}

export class RedisRateLimiter implements IRateLimiter {
  public constructor(
    private readonly redis: IRedisRateLimiterClient,
    private readonly clock: IClock = new SystemClock(),
  ) {}

  public async consume(
    policy: string,
    identifier: string,
    limit: number,
    windowSeconds: number,
  ): Promise<IRateLimitResult> {
    const nowMs = this.clock.now().getTime();
    const windowMs = windowSeconds * 1000;
    const member = `${nowMs}:${randomUUID()}`;

    const rawResult = await this.redis.eval(
      SLIDING_WINDOW_RATE_LIMIT_LUA,
      1,
      rateLimitRedisKey(policy, identifier),
      String(nowMs),
      String(windowMs),
      String(limit),
      member,
    );

    const tuple = Array.isArray(rawResult) ? rawResult : [1, 1, nowMs];
    const allowed = Number(tuple[0]) === 1;
    const count = Number(tuple[1] ?? 0);
    const oldestScoreMs = Number(tuple[2] ?? nowMs);
    const retryAfterMs = Math.max(0, oldestScoreMs + windowMs - nowMs);

    return {
      allowed,
      remaining: Math.max(0, limit - count),
      limit,
      retryAfterSeconds: allowed ? 0 : Math.max(1, Math.ceil(retryAfterMs / 1000)),
    };
  }
}
