import { DomainError } from '@/shared/domain/DomainError.js';

export class InvalidBatchConfigError extends DomainError {
  public constructor(message: string, details?: Record<string, unknown>) {
    super(message, 'INVALID_BATCH_CONFIG', 400, details);
  }
}
