import type { IClock } from '@/shared/application/IClock.js';
import type { IRateLimitResult, IRateLimiter } from '@/shared/application/IRateLimiter.js';
import { SystemClock } from '@/shared/infrastructure/clock/SystemClock.js';

export class InMemoryRateLimiter implements IRateLimiter {
  private readonly buckets = new Map<string, number[]>();

  public constructor(private readonly clock: IClock = new SystemClock()) {}

  public async consume(
    policy: string,
    identifier: string,
    limit: number,
    windowSeconds: number,
  ): Promise<IRateLimitResult> {
    const key = `${policy}:${identifier}`;
    const nowMs = this.clock.now().getTime();
    const windowStartMs = nowMs - windowSeconds * 1000;
    const activeTimestamps = (this.buckets.get(key) ?? []).filter((ts) => ts > windowStartMs);

    if (activeTimestamps.length >= limit) {
      const oldest = activeTimestamps[0] ?? nowMs;
      const retryAfterSeconds = Math.max(
        1,
        Math.ceil((oldest + windowSeconds * 1000 - nowMs) / 1000),
      );
      this.buckets.set(key, activeTimestamps);
      return {
        allowed: false,
        remaining: 0,
        limit,
        retryAfterSeconds,
      };
    }

    activeTimestamps.push(nowMs);
    this.buckets.set(key, activeTimestamps);
    return {
      allowed: true,
      remaining: Math.max(0, limit - activeTimestamps.length),
      limit,
      retryAfterSeconds: 0,
    };
  }
}
