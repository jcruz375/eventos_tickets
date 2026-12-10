import { DomainError } from '@/shared/domain/DomainError.js';

export class CheckinEventNotFoundError extends DomainError {
  public constructor(eventId: string) {
    super('Evento não encontrado para check-in.', 'EVENT_NOT_FOUND', 404, { eventId });
  }
}
