import { DomainError } from '@/shared/domain/DomainError.js';

export class EventCannotBePublishedError extends DomainError {
  public constructor(message: string, details?: Record<string, unknown>) {
    super(message, 'EVENT_CANNOT_BE_PUBLISHED', 422, details);
  }
}
