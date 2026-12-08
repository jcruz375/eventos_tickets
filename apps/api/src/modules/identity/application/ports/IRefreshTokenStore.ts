export type TRotateResult = 'OK' | 'NOT_FOUND' | 'REVOKED' | 'REUSE_DETECTED';

/**
 * Recebe tokens em texto: a implementa��o � respons�vel por nunca persistir o valor bruto.
 */
export interface IRefreshTokenStore {
  createFamily(familyId: string, userId: string, token: string, ttlSeconds: number): Promise<void>;
  rotate(
    familyId: string,
    presentedToken: string,
    nextToken: string,
    ttlSeconds: number,
  ): Promise<TRotateResult>;
  revokeFamily(familyId: string): Promise<void>;
}
