import { DomainError } from '@/shared/domain/DomainError.js';

export class CpfAlreadyInUseError extends DomainError {
  public constructor() {
    super('CPF j� cadastrado.', 'CPF_ALREADY_IN_USE', 409);
  }
}
