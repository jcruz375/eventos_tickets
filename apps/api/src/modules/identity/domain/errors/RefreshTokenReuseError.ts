import { DomainError } from '@/shared/domain/DomainError.js';

export class RefreshTokenReuseError extends DomainError {
  public constructor() {
    super('Refresh token reutilizado: sess�o revogada.', 'REFRESH_TOKEN_REUSED', 401);
  }
}
