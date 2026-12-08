export interface IRateLimitResult {
  allowed: boolean;
  remaining: number;
  limit: number;
  retryAfterSeconds: number;
}

export interface IRateLimiter {
  consume(
    policy: string,
    identifier: string,
    limit: number,
    windowSeconds: number,
  ): Promise<IRateLimitResult>;
}
