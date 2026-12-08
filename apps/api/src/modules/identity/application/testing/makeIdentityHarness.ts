import { FakeCpfProtectionService } from '@/modules/identity/application/testing/FakeCpfProtectionService.js';
import { FakePasswordHasher } from '@/modules/identity/application/testing/FakePasswordHasher.js';
import { FakeTokenService } from '@/modules/identity/application/testing/FakeTokenService.js';
import { InMemoryRefreshTokenStore } from '@/modules/identity/application/testing/InMemoryRefreshTokenStore.js';
import { InMemoryUserRepository } from '@/modules/identity/application/testing/InMemoryUserRepository.js';
import { SessionIssuer } from '@/modules/identity/application/services/SessionIssuer.js';
import { GetMeUseCase } from '@/modules/identity/application/use-cases/GetMeUseCase.js';
import { LoginUseCase } from '@/modules/identity/application/use-cases/LoginUseCase.js';
import { LogoutUseCase } from '@/modules/identity/application/use-cases/LogoutUseCase.js';
import { RefreshSessionUseCase } from '@/modules/identity/application/use-cases/RefreshSessionUseCase.js';
import { RegisterUserUseCase } from '@/modules/identity/application/use-cases/RegisterUserUseCase.js';
import type { ILogger } from '@/shared/application/ILogger.js';

export const TEST_REFRESH_TTL_SECONDS = 604800;
export const VALID_CPF = '52998224725';
export const OTHER_VALID_CPF = '12345678909';

export interface IIdentityHarness {
  userRepository: InMemoryUserRepository;
  refreshTokenStore: InMemoryRefreshTokenStore;
  tokenService: FakeTokenService;
  warnings: Record<string, unknown>[];
  register: RegisterUserUseCase;
  login: LoginUseCase;
  refresh: RefreshSessionUseCase;
  logout: LogoutUseCase;
  getMe: GetMeUseCase;
}

export function makeIdentityHarness(): IIdentityHarness {
  const userRepository = new InMemoryUserRepository();
  const refreshTokenStore = new InMemoryRefreshTokenStore();
  const tokenService = new FakeTokenService();
  const passwordHasher = new FakePasswordHasher();
  const warnings: Record<string, unknown>[] = [];
  const logger: ILogger = {
    warn: (data): void => {
      warnings.push(data);
    },
    info: (): void => undefined,
  };
  const sessionIssuer = new SessionIssuer(
    tokenService,
    refreshTokenStore,
    TEST_REFRESH_TTL_SECONDS,
  );

  return {
    userRepository,
    refreshTokenStore,
    tokenService,
    warnings,
    register: new RegisterUserUseCase(
      userRepository,
      passwordHasher,
      new FakeCpfProtectionService(),
      sessionIssuer,
    ),
    login: new LoginUseCase(userRepository, passwordHasher, sessionIssuer),
    refresh: new RefreshSessionUseCase(
      userRepository,
      tokenService,
      refreshTokenStore,
      logger,
      TEST_REFRESH_TTL_SECONDS,
    ),
    logout: new LogoutUseCase(tokenService, refreshTokenStore),
    getMe: new GetMeUseCase(userRepository),
  };
}
