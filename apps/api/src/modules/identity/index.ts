import type { IResolvers } from '@graphql-tools/utils';
import { RefreshSessionUseCase } from '@/modules/identity/application/use-cases/RefreshSessionUseCase.js';
import type { ICpfProtectionService } from '@/modules/identity/application/ports/ICpfProtectionService.js';
import type { IPasswordHasher } from '@/modules/identity/application/ports/IPasswordHasher.js';
import type { IRefreshTokenStore } from '@/modules/identity/application/ports/IRefreshTokenStore.js';
import type { ITokenService } from '@/modules/identity/application/ports/ITokenService.js';
import { SessionIssuer } from '@/modules/identity/application/services/SessionIssuer.js';
import { GetMeUseCase } from '@/modules/identity/application/use-cases/GetMeUseCase.js';
import { LoginUseCase } from '@/modules/identity/application/use-cases/LoginUseCase.js';
import { LogoutUseCase } from '@/modules/identity/application/use-cases/LogoutUseCase.js';
import { RegisterUserUseCase } from '@/modules/identity/application/use-cases/RegisterUserUseCase.js';
import type { IUserRepository } from '@/modules/identity/domain/repositories/IUserRepository.js';
import { createIdentityResolvers } from '@/modules/identity/presentation/graphql/resolvers.js';
import { env } from '@/shared/config/env.js';
import type { ILogger } from '@/shared/application/ILogger.js';
import { createRedisClient } from '@/shared/infrastructure/cache/redis.js';
import { createDb, createDbPool } from '@/shared/infrastructure/database/db.js';
import { logger } from '@/shared/infrastructure/logger/logger.js';
import type {
  IAccessTokenVerifier,
  IGraphQLContext,
} from '@/shared/presentation/graphql/context.js';
import { JwtTokenService } from './infrastructure/auth/JwtTokenService.js';
import { RedisRefreshTokenStore } from './infrastructure/cache/RedisRefreshTokenStore.js';
import { Argon2PasswordHasher } from './infrastructure/crypto/Argon2PasswordHasher.js';
import { CpfProtectionService } from './infrastructure/crypto/CpfProtectionService.js';
import { DrizzleUserRepository } from './infrastructure/persistence/DrizzleUserRepository.js';

export type { TUserRole } from '@/modules/identity/domain/constants.js';

export interface IUserIdentitySummary {
  id: string;
  name: string;
  email: string;
  cpfHash: string;
  cpfMasked: string;
}

export interface IIdentityFacade extends IAccessTokenVerifier {
  verifyAccessToken: IAccessTokenVerifier['verifyAccessToken'];
  findUserIdentityById(userId: string): Promise<IUserIdentitySummary | null>;
  findUserIdentityByEmail(email: string): Promise<IUserIdentitySummary | null>;
  findUserIdentityByCpfHash(cpfHash: string): Promise<IUserIdentitySummary | null>;
}

export interface IIdentityModule {
  facade: IIdentityFacade;
  resolvers: IResolvers<unknown, IGraphQLContext>;
  dispose(): Promise<void>;
}

export interface IIdentityModuleDeps {
  userRepository: IUserRepository;
  passwordHasher: IPasswordHasher;
  cpfProtection: ICpfProtectionService;
  tokenService: ITokenService;
  refreshTokenStore: IRefreshTokenStore;
  logger: ILogger;
  refreshTtlSeconds: number;
  dispose?: () => Promise<void>;
}

export function createIdentityModuleWithDeps(deps: IIdentityModuleDeps): IIdentityModule {
  const sessionIssuer = new SessionIssuer(
    deps.tokenService,
    deps.refreshTokenStore,
    deps.refreshTtlSeconds,
  );

  const resolvers = createIdentityResolvers({
    register: new RegisterUserUseCase(
      deps.userRepository,
      deps.passwordHasher,
      deps.cpfProtection,
      sessionIssuer,
    ),
    login: new LoginUseCase(deps.userRepository, deps.passwordHasher, sessionIssuer),
    refresh: new RefreshSessionUseCase(
      deps.userRepository,
      deps.tokenService,
      deps.refreshTokenStore,
      deps.logger,
      deps.refreshTtlSeconds,
    ),
    logout: new LogoutUseCase(deps.tokenService, deps.refreshTokenStore),
    getMe: new GetMeUseCase(deps.userRepository),
  });

  return {
    facade: {
      verifyAccessToken: (token: string) => deps.tokenService.verifyAccessToken(token),
      findUserIdentityById: async (userId: string): Promise<IUserIdentitySummary | null> => {
        const user = await deps.userRepository.findById(userId);
        if (!user) {
          return null;
        }
        return {
          id: user.id,
          name: user.name,
          email: user.email.value,
          cpfHash: user.cpfHash,
          cpfMasked: user.cpfMasked,
        };
      },
      findUserIdentityByEmail: async (email: string): Promise<IUserIdentitySummary | null> => {
        const user = await deps.userRepository.findByEmail(email.trim().toLowerCase());
        if (!user) {
          return null;
        }
        return {
          id: user.id,
          name: user.name,
          email: user.email.value,
          cpfHash: user.cpfHash,
          cpfMasked: user.cpfMasked,
        };
      },
      findUserIdentityByCpfHash: async (cpfHash: string): Promise<IUserIdentitySummary | null> => {
        const user = await deps.userRepository.findByCpfHash(cpfHash);
        if (!user) {
          return null;
        }
        return {
          id: user.id,
          name: user.name,
          email: user.email.value,
          cpfHash: user.cpfHash,
          cpfMasked: user.cpfMasked,
        };
      },
    },
    resolvers,
    dispose: async (): Promise<void> => {
      await deps.dispose?.();
    },
  };
}

export function createIdentityModule(): IIdentityModule {
  const pool = createDbPool(env.DATABASE_URL);
  const redis = createRedisClient(env.REDIS_URL);

  return createIdentityModuleWithDeps({
    userRepository: new DrizzleUserRepository(createDb(pool)),
    passwordHasher: new Argon2PasswordHasher(),
    cpfProtection: new CpfProtectionService(env.CPF_ENCRYPTION_KEY, env.CPF_HASH_PEPPER),
    tokenService: new JwtTokenService({
      accessSecret: env.JWT_ACCESS_SECRET,
      refreshSecret: env.JWT_REFRESH_SECRET,
      accessExpiresIn: env.JWT_ACCESS_EXPIRES_IN,
      refreshTtlSeconds: env.JWT_REFRESH_TTL_SECONDS,
    }),
    refreshTokenStore: new RedisRefreshTokenStore(redis),
    logger: {
      warn: (data, message): void => {
        logger.warn(data, message);
      },
      info: (data, message): void => {
        logger.info(data, message);
      },
    },
    refreshTtlSeconds: env.JWT_REFRESH_TTL_SECONDS,
    dispose: async (): Promise<void> => {
      await redis.quit();
      await pool.end();
    },
  });
}
