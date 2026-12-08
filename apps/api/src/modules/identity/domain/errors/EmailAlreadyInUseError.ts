import { DomainError } from '@/shared/domain/DomainError.js';

export class EmailAlreadyInUseError extends DomainError {
  public constructor() {
    super('E-mail j� cadastrado.', 'EMAIL_ALREADY_IN_USE', 409);
  }
}
