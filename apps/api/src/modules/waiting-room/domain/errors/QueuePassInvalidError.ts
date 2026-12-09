import { DomainError } from '@/shared/domain/DomainError.js';

export class QueuePassInvalidError extends DomainError {
  public constructor(eventId: string) {
    super('Queue-Pass inválido ou expirado para este evento.', 'QUEUE_PASS_INVALID', 403, {
      eventId,
    });
  }
}
