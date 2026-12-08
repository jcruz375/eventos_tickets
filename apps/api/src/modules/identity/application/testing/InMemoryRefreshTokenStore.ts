import type {
  IRefreshTokenStore,
  TRotateResult,
} from '@/modules/identity/application/ports/IRefreshTokenStore.js';

interface IFamily {
  userId: string;
  currentToken: string;
  isRevoked: boolean;
}

export class InMemoryRefreshTokenStore implements IRefreshTokenStore {
  public readonly families = new Map<string, IFamily>();

  public createFamily(familyId: string, userId: string, token: string): Promise<void> {
    this.families.set(familyId, { userId, currentToken: token, isRevoked: false });
    return Promise.resolve();
  }

  public rotate(
    familyId: string,
    presentedToken: string,
    nextToken: string,
  ): Promise<TRotateResult> {
    const family = this.families.get(familyId);
    if (!family) {
      return Promise.resolve('NOT_FOUND');
    }
    if (family.isRevoked) {
      return Promise.resolve('REVOKED');
    }
    if (family.currentToken !== presentedToken) {
      family.isRevoked = true;
      return Promise.resolve('REUSE_DETECTED');
    }
    family.currentToken = nextToken;
    return Promise.resolve('OK');
  }

  public revokeFamily(familyId: string): Promise<void> {
    const family = this.families.get(familyId);
    if (family) {
      family.isRevoked = true;
    }
    return Promise.resolve();
  }
}
