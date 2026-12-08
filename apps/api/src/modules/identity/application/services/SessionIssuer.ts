import { randomUUID } from 'node:crypto';
import type {
  IAuthSessionOutput,
  IAuthUserOutput,
} from '@/modules/identity/application/dtos/types.js';
import type { IRefreshTokenStore } from '@/modules/identity/application/ports/IRefreshTokenStore.js';
import type { ITokenService } from '@/modules/identity/application/ports/ITokenService.js';
import type { User } from '@/modules/identity/domain/entities/User.js';

export function toAuthUserOutput(user: User): IAuthUserOutput {
  return {
    id: user.id,
    name: user.name,
    email: user.email.value,
    cpfMasked: user.cpfMasked,
    role: user.role,
    createdAt: user.createdAt,
  };
}

export class SessionIssuer {
  public constructor(
    private readonly tokenService: ITokenService,
    private readonly refreshTokenStore: IRefreshTokenStore,
    private readonly refreshTtlSeconds: number,
  ) {}

  public async issue(user: User): Promise<IAuthSessionOutput> {
    const familyId = randomUUID();
    const accessToken = this.tokenService.signAccessToken({ userId: user.id, role: user.role });
    const refreshToken = this.tokenService.signRefreshToken({
      userId: user.id,
      role: user.role,
      familyId,
    });
    await this.refreshTokenStore.createFamily(
      familyId,
      user.id,
      refreshToken,
      this.refreshTtlSeconds,
    );
    return { user: toAuthUserOutput(user), accessToken, refreshToken };
  }
}
