import { DomainError } from '@/shared/domain/DomainError.js';

export class InvalidCpfError extends DomainError {
  public constructor() {
    super('CPF inv�lido.', 'INVALID_CPF', 400);
  }
}
