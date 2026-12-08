import { DomainError } from '@/shared/domain/DomainError.js';

export class UnauthenticatedError extends DomainError {
  public constructor() {
    super('Autentica��o necess�ria.', 'UNAUTHENTICATED', 401);
  }
}
