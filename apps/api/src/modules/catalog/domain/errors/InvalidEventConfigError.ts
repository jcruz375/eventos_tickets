import { DomainError } from '@/shared/domain/DomainError.js';

export class InvalidEventConfigError extends DomainError {
  public constructor(message: string, details?: Record<string, unknown>) {
    super(message, 'INVALID_EVENT_CONFIG', 400, details);
  }
}
