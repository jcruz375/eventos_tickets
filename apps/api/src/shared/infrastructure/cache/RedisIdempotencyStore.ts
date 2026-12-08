import type {
  IIdempotencyStore,
  TIdempotencyAcquireResult,
} from '@/shared/application/IIdempotencyStore.js';

export const IDEMPOTENCY_KEY_PREFIX = 'idem:';
export const DEFAULT_IDEMPOTENCY_TTL_SECONDS = 86_400;
export const IN_PROGRESS_IDEMPOTENCY_TTL_SECONDS = 60;

export function idempotencyRedisKey(scope: string, key: string): string {
  return `${IDEMPOTENCY_KEY_PREFIX}${scope}:${key}`;
}

export interface IRedisIdempotencyClient {
  get(key: string): Promise<string | null>;
  set(
    key: string,
    value: string,
    secondsToken: 'EX',
    seconds: number,
    nxToken?: 'NX',
  ): Promise<'OK' | null>;
  del(key: string): Promise<number>;
}

interface IStoredIdempotencyRecord<TResult> {
  status: 'IN_PROGRESS' | 'COMPLETED';
  requestHash: string;
  response?: TResult;
}

export class RedisIdempotencyStore implements IIdempotencyStore {
  public constructor(private readonly redis: IRedisIdempotencyClient) {}

  public async acquire<TResult>(
    scope: string,
    key: string,
    requestHash: string,
  ): Promise<TIdempotencyAcquireResult<TResult>> {
    const redisKey = idempotencyRedisKey(scope, key);
    const pendingPayload: IStoredIdempotencyRecord<TResult> = {
      status: 'IN_PROGRESS',
      requestHash,
    };

    const acquired = await this.redis.set(
      redisKey,
      JSON.stringify(pendingPayload),
      'EX',
      IN_PROGRESS_IDEMPOTENCY_TTL_SECONDS,
      'NX',
    );
    if (acquired === 'OK') {
      return { status: 'ACQUIRED' };
    }

    const raw = await this.redis.get(redisKey);
    if (!raw) {
      const retryAcquire = await this.redis.set(
        redisKey,
        JSON.stringify(pendingPayload),
        'EX',
        IN_PROGRESS_IDEMPOTENCY_TTL_SECONDS,
        'NX',
      );
      if (retryAcquire === 'OK') {
        return { status: 'ACQUIRED' };
      }
      return { status: 'CONFLICT_IN_PROGRESS' };
    }

    const parsed = JSON.parse(raw) as IStoredIdempotencyRecord<TResult>;
    if (parsed.requestHash !== requestHash) {
      return { status: 'CONFLICT_PAYLOAD' };
    }
    if (parsed.status === 'IN_PROGRESS') {
      return { status: 'CONFLICT_IN_PROGRESS' };
    }
    return { status: 'REPLAY', response: parsed.response as TResult };
  }

  public async complete<TResult>(
    scope: string,
    key: string,
    requestHash: string,
    response: TResult,
    ttlSeconds: number = DEFAULT_IDEMPOTENCY_TTL_SECONDS,
  ): Promise<void> {
    const redisKey = idempotencyRedisKey(scope, key);
    const completedPayload: IStoredIdempotencyRecord<TResult> = {
      status: 'COMPLETED',
      requestHash,
      response,
    };
    await this.redis.set(redisKey, JSON.stringify(completedPayload), 'EX', ttlSeconds);
  }

  public async release(scope: string, key: string): Promise<void> {
    await this.redis.del(idempotencyRedisKey(scope, key));
  }
}
