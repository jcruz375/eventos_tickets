import { DomainError } from '@/shared/domain/DomainError.js';

export class EventOwnershipError extends DomainError {
  public constructor(eventId: string) {
    super('Você não tem permissão para gerenciar este evento.', 'FORBIDDEN', 403, { eventId });
  }
}
