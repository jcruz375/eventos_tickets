import { DomainError } from '@/shared/domain/DomainError.js';

export class TicketNotFoundError extends DomainError {
  public constructor(ticketId: string) {
    super('Ingresso não encontrado.', 'TICKET_NOT_FOUND', 404, { ticketId });
  }
}
