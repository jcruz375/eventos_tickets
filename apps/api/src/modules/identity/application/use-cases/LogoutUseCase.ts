import type { ILogoutInput } from '@/modules/identity/application/dtos/types.js';
import type { IRefreshTokenStore } from '@/modules/identity/application/ports/IRefreshTokenStore.js';
import type { ITokenService } from '@/modules/identity/application/ports/ITokenService.js';

export class LogoutUseCase {
  public constructor(
    private readonly tokenService: ITokenService,
    private readonly refreshTokenStore: IRefreshTokenStore,
  ) {}

  public async execute(input: ILogoutInput): Promise<void> {
    const payload = this.tokenService.verifyRefreshToken(input.refreshToken);
    if (!payload) {
      return;
    }
    await this.refreshTokenStore.revokeFamily(payload.familyId);
  }
}
