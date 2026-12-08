import { randomUUID } from 'node:crypto';
import jwt, { type SignOptions } from 'jsonwebtoken';
import type {
  IAccessTokenPayload,
  IRefreshTokenPayload,
  ITokenService,
} from '@/modules/identity/application/ports/ITokenService.js';
import { USER_ROLE_VALUES, type TUserRole } from '@/modules/identity/domain/constants.js';

const ACCESS_TYPE = 'access';
const REFRESH_TYPE = 'refresh';

export interface IJwtTokenServiceConfig {
  accessSecret: string;
  refreshSecret: string;
  accessExpiresIn: string;
  refreshTtlSeconds: number;
}

interface IDecodedClaims {
  sub?: unknown;
  role?: unknown;
  fam?: unknown;
  type?: unknown;
}

function toRole(value: unknown): TUserRole | null {
  return USER_ROLE_VALUES.find((role) => role === value) ?? null;
}

export class JwtTokenService implements ITokenService {
  public constructor(private readonly config: IJwtTokenServiceConfig) {}

  public signAccessToken(payload: IAccessTokenPayload): string {
    return jwt.sign({ role: payload.role, type: ACCESS_TYPE }, this.config.accessSecret, {
      subject: payload.userId,
      jwtid: randomUUID(),
      expiresIn: this.config.accessExpiresIn as SignOptions['expiresIn'],
    });
  }

  public verifyAccessToken(token: string): IAccessTokenPayload | null {
    const claims = this.verify(token, this.config.accessSecret, ACCESS_TYPE);
    if (!claims) {
      return null;
    }
    const role = toRole(claims.role);
    if (typeof claims.sub !== 'string' || !role) {
      return null;
    }
    return { userId: claims.sub, role };
  }

  public signRefreshToken(payload: IRefreshTokenPayload): string {
    return jwt.sign(
      { role: payload.role, fam: payload.familyId, type: REFRESH_TYPE },
      this.config.refreshSecret,
      {
        subject: payload.userId,
        jwtid: randomUUID(),
        expiresIn: this.config.refreshTtlSeconds,
      },
    );
  }

  public verifyRefreshToken(token: string): IRefreshTokenPayload | null {
    const claims = this.verify(token, this.config.refreshSecret, REFRESH_TYPE);
    if (!claims) {
      return null;
    }
    const role = toRole(claims.role);
    if (typeof claims.sub !== 'string' || typeof claims.fam !== 'string' || !role) {
      return null;
    }
    return { userId: claims.sub, role, familyId: claims.fam };
  }

  private verify(token: string, secret: string, expectedType: string): IDecodedClaims | null {
    try {
      const decoded = jwt.verify(token, secret);
      if (typeof decoded === 'string') {
        return null;
      }
      const claims: IDecodedClaims = decoded;
      return claims.type === expectedType ? claims : null;
    } catch {
      return null;
    }
  }
}
