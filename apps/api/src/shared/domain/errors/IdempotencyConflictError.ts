import { DomainError } from '@/shared/domain/DomainError.js';

export class IdempotencyConflictError extends DomainError {
  public constructor(
    message = 'Requisição duplicada em andamento ou com parâmetros divergentes para esta Idempotency-Key.',
    details?: Record<string, unknown>,
  ) {
    super(message, 'IDEMPOTENCY_CONFLICT', 409, details);
  }
}
