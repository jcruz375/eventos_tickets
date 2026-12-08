import { createIdentityModuleWithDeps, type IIdentityModule } from '@/modules/identity/index.js';
import { FakeCpfProtectionService } from '@/modules/identity/application/testing/FakeCpfProtectionService.js';
import { FakePasswordHasher } from '@/modules/identity/application/testing/FakePasswordHasher.js';
import { FakeTokenService } from '@/modules/identity/application/testing/FakeTokenService.js';
import { InMemoryRefreshTokenStore } from '@/modules/identity/application/testing/InMemoryRefreshTokenStore.js';
import { InMemoryUserRepository } from '@/modules/identity/application/testing/InMemoryUserRepository.js';
import { TEST_REFRESH_TTL_SECONDS } from '@/modules/identity/application/testing/makeIdentityHarness.js';

export function makeInMemoryIdentityModule(): IIdentityModule {
  return createIdentityModuleWithDeps({
    userRepository: new InMemoryUserRepository(),
    passwordHasher: new FakePasswordHasher(),
    cpfProtection: new FakeCpfProtectionService(),
    tokenService: new FakeTokenService(),
    refreshTokenStore: new InMemoryRefreshTokenStore(),
    logger: { warn: (): void => undefined, info: (): void => undefined },
    refreshTtlSeconds: TEST_REFRESH_TTL_SECONDS,
  });
}
