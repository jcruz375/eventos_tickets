import { DomainError } from '@/shared/domain/DomainError.js';

export class TicketCannotBeCancelledError extends DomainError {
  public constructor(ticketId: string, status: string) {
    super(
      `Ingresso no estado ${status} não pode ser cancelado.`,
      'TICKET_CANNOT_BE_CANCELLED',
      409,
      { ticketId, status },
    );
  }
}
