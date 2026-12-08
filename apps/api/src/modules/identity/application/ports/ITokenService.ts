import type { TUserRole } from '@/modules/identity/domain/constants.js';

export interface IAccessTokenPayload {
  userId: string;
  role: TUserRole;
}

export interface IRefreshTokenPayload {
  userId: string;
  role: TUserRole;
  familyId: string;
}

export interface ITokenService {
  signAccessToken(payload: IAccessTokenPayload): string;
  verifyAccessToken(token: string): IAccessTokenPayload | null;
  signRefreshToken(payload: IRefreshTokenPayload): string;
  verifyRefreshToken(token: string): IRefreshTokenPayload | null;
}
