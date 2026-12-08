import type { Redis } from 'ioredis';
import type {
  IRefreshTokenStore,
  TRotateResult,
} from '@/modules/identity/application/ports/IRefreshTokenStore.js';
import { hashToken } from '@/shared/infrastructure/crypto/hmac.js';

const KEY_PREFIX = 'auth:rt:';
const STATUS_ACTIVE = 'ACTIVE';
const STATUS_REVOKED = 'REVOKED';

const ROTATE_SCRIPT = `
local key = KEYS[1]
if redis.call('EXISTS', key) == 0 then return 'NOT_FOUND' end
if redis.call('HGET', key, 'status') == 'REVOKED' then return 'REVOKED' end
local current = redis.call('HGET', key, 'currentTokenHash')
if current ~= ARGV[1] then
  redis.call('HSET', key, 'status', 'REVOKED')
  return 'REUSE_DETECTED'
end
redis.call('HSET', key, 'currentTokenHash', ARGV[2], 'rotatedAt', ARGV[4])
redis.call('EXPIRE', key, ARGV[3])
return 'OK'
`;

const REVOKE_SCRIPT = `
if redis.call('EXISTS', KEYS[1]) == 1 then
  redis.call('HSET', KEYS[1], 'status', 'REVOKED')
end
return 1
`;

const ROTATE_RESULTS: readonly TRotateResult[] = ['OK', 'NOT_FOUND', 'REVOKED', 'REUSE_DETECTED'];

export function refreshFamilyKey(familyId: string): string {
  return `${KEY_PREFIX}${familyId}`;
}

export class RedisRefreshTokenStore implements IRefreshTokenStore {
  public constructor(private readonly redis: Redis) {}

  public async createFamily(
    familyId: string,
    userId: string,
    token: string,
    ttlSeconds: number,
  ): Promise<void> {
    const key = refreshFamilyKey(familyId);
    const now = new Date().toISOString();
    await this.redis
      .multi()
      .hset(key, {
        userId,
        currentTokenHash: hashToken(token),
        status: STATUS_ACTIVE,
        createdAt: now,
        rotatedAt: now,
      })
      .expire(key, ttlSeconds)
      .exec();
  }

  public async rotate(
    familyId: string,
    presentedToken: string,
    nextToken: string,
    ttlSeconds: number,
  ): Promise<TRotateResult> {
    const raw = await this.redis.eval(
      ROTATE_SCRIPT,
      1,
      refreshFamilyKey(familyId),
      hashToken(presentedToken),
      hashToken(nextToken),
      String(ttlSeconds),
      new Date().toISOString(),
    );
    const result = ROTATE_RESULTS.find((candidate) => candidate === raw);
    if (!result) {
      throw new Error('Resposta inesperada do script de rota��o de refresh token.');
    }
    return result;
  }

  public async revokeFamily(familyId: string): Promise<void> {
    await this.redis.eval(REVOKE_SCRIPT, 1, refreshFamilyKey(familyId));
  }
}

export { STATUS_REVOKED };
