import { randomUUID } from 'node:crypto';
import type {
  IAccessTokenPayload,
  IRefreshTokenPayload,
  ITokenService,
} from '@/modules/identity/application/ports/ITokenService.js';
import { USER_ROLE_VALUES, type TUserRole } from '@/modules/identity/domain/constants.js';

function parseRole(value: string | undefined): TUserRole | null {
  return USER_ROLE_VALUES.find((role) => role === value) ?? null;
}

export class FakeTokenService implements ITokenService {
  public signAccessToken(payload: IAccessTokenPayload): string {
    return `access|${payload.userId}|${payload.role}|${randomUUID()}`;
  }

  public verifyAccessToken(token: string): IAccessTokenPayload | null {
    const [kind, userId, roleValue] = token.split('|');
    const role = parseRole(roleValue);
    if (kind !== 'access' || !userId || !role) {
      return null;
    }
    return { userId, role };
  }

  public signRefreshToken(payload: IRefreshTokenPayload): string {
    return `refresh|${payload.userId}|${payload.role}|${payload.familyId}|${randomUUID()}`;
  }

  public verifyRefreshToken(token: string): IRefreshTokenPayload | null {
    const [kind, userId, roleValue, familyId] = token.split('|');
    const role = parseRole(roleValue);
    if (kind !== 'refresh' || !userId || !role || !familyId) {
      return null;
    }
    return { userId, role, familyId };
  }
}
