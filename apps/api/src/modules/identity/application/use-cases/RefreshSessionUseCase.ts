import type {
  IAuthSessionOutput,
  IRefreshSessionInput,
} from '@/modules/identity/application/dtos/types.js';
import type { IRefreshTokenStore } from '@/modules/identity/application/ports/IRefreshTokenStore.js';
import type { ITokenService } from '@/modules/identity/application/ports/ITokenService.js';
import { toAuthUserOutput } from '@/modules/identity/application/services/SessionIssuer.js';
import { InvalidRefreshTokenError } from '@/modules/identity/domain/errors/InvalidRefreshTokenError.js';
import { RefreshTokenReuseError } from '@/modules/identity/domain/errors/RefreshTokenReuseError.js';
import type { IUserRepository } from '@/modules/identity/domain/repositories/IUserRepository.js';
import type { ILogger } from '@/shared/application/ILogger.js';

export class RefreshSessionUseCase {
  public constructor(
    private readonly userRepository: IUserRepository,
    private readonly tokenService: ITokenService,
    private readonly refreshTokenStore: IRefreshTokenStore,
    private readonly logger: ILogger,
    private readonly refreshTtlSeconds: number,
  ) {}

  public async execute(input: IRefreshSessionInput): Promise<IAuthSessionOutput> {
    const payload = this.tokenService.verifyRefreshToken(input.refreshToken);
    if (!payload) {
      throw new InvalidRefreshTokenError();
    }
    const user = await this.userRepository.findById(payload.userId);
    if (!user) {
      throw new InvalidRefreshTokenError();
    }

    const nextRefreshToken = this.tokenService.signRefreshToken({
      userId: user.id,
      role: user.role,
      familyId: payload.familyId,
    });
    const result = await this.refreshTokenStore.rotate(
      payload.familyId,
      input.refreshToken,
      nextRefreshToken,
      this.refreshTtlSeconds,
    );

    if (result === 'REUSE_DETECTED') {
      this.logger.warn(
        { event: 'auth.refresh_token_reuse_detected', userId: user.id, familyId: payload.familyId },
        'Refresh token reuse detected: family revoked',
      );
      throw new RefreshTokenReuseError();
    }
    if (result !== 'OK') {
      throw new InvalidRefreshTokenError();
    }

    return {
      user: toAuthUserOutput(user),
      accessToken: this.tokenService.signAccessToken({ userId: user.id, role: user.role }),
      refreshToken: nextRefreshToken,
    };
  }
}
