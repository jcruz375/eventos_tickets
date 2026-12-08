import { DomainError } from '@/shared/domain/DomainError.js';

export class ForbiddenError extends DomainError {
  public constructor() {
    super('Acesso negado.', 'FORBIDDEN', 403);
  }
}
