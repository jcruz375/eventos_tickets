import { DomainError } from '@/shared/domain/DomainError.js';

export class InvalidNameError extends DomainError {
  public constructor() {
    super('Nome inv�lido.', 'INVALID_NAME', 400);
  }
}
