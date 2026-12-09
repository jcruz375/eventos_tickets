import { DomainError } from '@/shared/domain/DomainError.js';

export class TicketNotOwnedError extends DomainError {
  public constructor(ticketId: string) {
    super('Você não é o titular deste ingresso.', 'TICKET_NOT_OWNED', 403, { ticketId });
  }
}
