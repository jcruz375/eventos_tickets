import { DomainError } from '@/shared/domain/DomainError.js';

export class InvalidEmailError extends DomainError {
  public constructor() {
    super('E-mail inv�lido.', 'INVALID_EMAIL', 400);
  }
}
