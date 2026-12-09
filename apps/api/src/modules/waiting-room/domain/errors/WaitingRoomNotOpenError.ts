import { DomainError } from '@/shared/domain/DomainError.js';

export class WaitingRoomNotOpenError extends DomainError {
  public constructor(eventId: string) {
    super('Sala de espera não está aberta para este evento.', 'WAITING_ROOM_NOT_OPEN', 409, {
      eventId,
    });
  }
}
