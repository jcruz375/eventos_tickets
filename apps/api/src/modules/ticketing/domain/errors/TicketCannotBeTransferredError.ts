import { DomainError } from '@/shared/domain/DomainError.js';

export class TicketCannotBeTransferredError extends DomainError {
  public constructor(ticketId: string, status: string) {
    super('Ingresso não pode ser transferido neste status.', 'TICKET_CANNOT_BE_TRANSFERRED', 409, {
      ticketId,
      status,
    });
  }
}
