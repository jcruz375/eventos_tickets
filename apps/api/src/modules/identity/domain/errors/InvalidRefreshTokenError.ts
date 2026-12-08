import { DomainError } from '@/shared/domain/DomainError.js';

export class InvalidRefreshTokenError extends DomainError {
  public constructor() {
    super('Refresh token inv�lido ou expirado.', 'INVALID_REFRESH_TOKEN', 401);
  }
}
