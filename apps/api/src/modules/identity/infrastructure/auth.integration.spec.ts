import { eq } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Redis } from 'ioredis';
import type { Pool } from 'pg';
import { SessionIssuer } from '@/modules/identity/application/services/SessionIssuer.js';
import { LoginUseCase } from '@/modules/identity/application/use-cases/LoginUseCase.js';
import { LogoutUseCase } from '@/modules/identity/application/use-cases/LogoutUseCase.js';
import { RefreshSessionUseCase } from '@/modules/identity/application/use-cases/RefreshSessionUseCase.js';
import { RegisterUserUseCase } from '@/modules/identity/application/use-cases/RegisterUserUseCase.js';
import { InvalidRefreshTokenError } from '@/modules/identity/domain/errors/InvalidRefreshTokenError.js';
import { RefreshTokenReuseError } from '@/modules/identity/domain/errors/RefreshTokenReuseError.js';
import { env } from '@/shared/config/env.js';
import { createDb, createDbPool, type TDrizzleDb } from '@/shared/infrastructure/database/db.js';
import { runMigrations } from '@/shared/infrastructure/database/migrate.js';
import { createRedisClient } from '@/shared/infrastructure/cache/redis.js';
import { hashToken } from '@/shared/infrastructure/crypto/hmac.js';
import { JwtTokenService } from './auth/JwtTokenService.js';
import { RedisRefreshTokenStore, refreshFamilyKey } from './cache/RedisRefreshTokenStore.js';
import { Argon2PasswordHasher } from './crypto/Argon2PasswordHasher.js';
import { CpfProtectionService } from './crypto/CpfProtectionService.js';
import { DrizzleUserRepository } from './persistence/DrizzleUserRepository.js';
import { users } from './persistence/schema.js';

function randomValidCpf(): string {
  const base = Array.from({ length: 9 }, () => Math.floor(Math.random() * 10));
  const digit = (digits: number[], weight: number): number => {
    const sum = digits.reduce((acc, value, index) => acc + value * (weight - index), 0);
    const remainder = sum % 11;
    return remainder < 2 ? 0 : 11 - remainder;
  };
  const first = digit(base, 10);
  const second = digit([...base, first], 11);
  const cpf = [...base, first, second].join('');
  return /^(\d)\1+$/.test(cpf) ? randomValidCpf() : cpf;
}

describe('identity auth (Postgres + Redis reais)', () => {
  let pool: Pool;
  let db: TDrizzleDb;
  let redis: Redis;
  const createdEmails: string[] = [];
  const familyKeys: string[] = [];

  const tokenService = new JwtTokenService({
    accessSecret: env.JWT_ACCESS_SECRET,
    refreshSecret: env.JWT_REFRESH_SECRET,
    accessExpiresIn: env.JWT_ACCESS_EXPIRES_IN,
    refreshTtlSeconds: env.JWT_REFRESH_TTL_SECONDS,
  });

  function build(): {
    register: RegisterUserUseCase;
    login: LoginUseCase;
    refresh: RefreshSessionUseCase;
    logout: LogoutUseCase;
  } {
    const userRepository = new DrizzleUserRepository(db);
    const store = new RedisRefreshTokenStore(redis);
    const issuer = new SessionIssuer(tokenService, store, env.JWT_REFRESH_TTL_SECONDS);
    const hasher = new Argon2PasswordHasher();
    const cpfProtection = new CpfProtectionService(env.CPF_ENCRYPTION_KEY, env.CPF_HASH_PEPPER);
    return {
      register: new RegisterUserUseCase(userRepository, hasher, cpfProtection, issuer),
      login: new LoginUseCase(userRepository, hasher, issuer),
      refresh: new RefreshSessionUseCase(
        userRepository,
        tokenService,
        store,
        { warn: (): void => undefined, info: (): void => undefined },
        env.JWT_REFRESH_TTL_SECONDS,
      ),
      logout: new LogoutUseCase(tokenService, store),
    };
  }

  async function registerFresh(): Promise<{
    cpf: string;
    email: string;
    password: string;
    refreshToken: string;
    familyId: string;
  }> {
    const cpf = randomValidCpf();
    const email = `it-${Date.now()}-${Math.random().toString(36).slice(2)}@example.com`;
    const password = 'senha-forte-123';
    createdEmails.push(email);
    const session = await build().register.execute({
      name: 'Integration User',
      email,
      cpf,
      password,
    });
    const payload = tokenService.verifyRefreshToken(session.refreshToken);
    if (!payload) {
      throw new Error('refresh token inv�lido');
    }
    familyKeys.push(refreshFamilyKey(payload.familyId));
    return { cpf, email, password, refreshToken: session.refreshToken, familyId: payload.familyId };
  }

  beforeAll(async () => {
    await runMigrations(env.DATABASE_URL);
    pool = createDbPool(env.DATABASE_URL);
    db = createDb(pool);
    redis = createRedisClient(env.REDIS_URL);
  });

  afterAll(async () => {
    for (const email of createdEmails) {
      await db.delete(users).where(eq(users.email, email));
    }
    if (familyKeys.length > 0) {
      await redis.del(...familyKeys);
    }
    await redis.quit();
    await pool.end();
  });

  it('persists CPF encrypted/hashed/masked and an argon2id password hash', async () => {
    const { cpf, email, password } = await registerFresh();
    const rows = await db.select().from(users).where(eq(users.email, email));
    const row = rows[0];

    expect(row).toBeDefined();
    expect(row?.passwordHash.startsWith('$argon2id$')).toBe(true);
    expect(row?.passwordHash).not.toContain(password);
    expect(row?.cpfEncrypted).not.toContain(cpf);
    expect(row?.cpfHash).toMatch(/^[0-9a-f]{64}$/);
    expect(row?.cpfMasked).toBe(`***.${cpf.slice(3, 6)}.${cpf.slice(6, 9)}-**`);
  });

  it('stores only the token hash in the Redis family HASH', async () => {
    const { email, password, familyId } = await registerFresh();
    const session = await build().login.execute({ email, password });
    const payload = tokenService.verifyRefreshToken(session.refreshToken);
    expect(payload).not.toBeNull();
    if (payload) {
      familyKeys.push(refreshFamilyKey(payload.familyId));
    }

    const stored = await redis.hgetall(refreshFamilyKey(payload?.familyId ?? ''));
    expect(stored.currentTokenHash).toBe(hashToken(session.refreshToken));
    expect(JSON.stringify(stored)).not.toContain(session.refreshToken);
    expect(stored.status).toBe('ACTIVE');
    expect(familyId).toBeTruthy();
  });

  it('revokes the entire family when an old refresh token is reused', async () => {
    const { refreshToken: rt1, familyId } = await registerFresh();
    const { refresh } = build();

    const second = await refresh.execute({ refreshToken: rt1 });
    const rt2 = second.refreshToken;
    expect(rt2).not.toBe(rt1);

    await expect(refresh.execute({ refreshToken: rt1 })).rejects.toThrow(RefreshTokenReuseError);
    expect(await redis.hget(refreshFamilyKey(familyId), 'status')).toBe('REVOKED');

    await expect(refresh.execute({ refreshToken: rt2 })).rejects.toThrow(InvalidRefreshTokenError);
  });

  it('logout revokes the family', async () => {
    const { refreshToken, familyId } = await registerFresh();
    const { logout, refresh } = build();

    await logout.execute({ refreshToken });
    expect(await redis.hget(refreshFamilyKey(familyId), 'status')).toBe('REVOKED');
    await expect(refresh.execute({ refreshToken })).rejects.toThrow(InvalidRefreshTokenError);
  });
});
