import { DomainError } from '@/shared/domain/DomainError.js';

export class InvalidCredentialsError extends DomainError {
  public constructor() {
    super('Credenciais inv�lidas.', 'INVALID_CREDENTIALS', 401);
  }
}
