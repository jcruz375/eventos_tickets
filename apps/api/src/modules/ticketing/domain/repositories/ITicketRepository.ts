import type { Ticket } from '@/modules/ticketing/domain/entities/Ticket.js';
import type { ITransactionContext } from '@/shared/application/IUnitOfWork.js';

export interface ITicketRepository {
  saveMany(tickets: readonly Ticket[], tx?: ITransactionContext): Promise<void>;
  updateMany(tickets: readonly Ticket[], tx?: ITransactionContext): Promise<void>;
  findByIdForUpdate(ticketId: string, tx: ITransactionContext): Promise<Ticket | null>;
  findByOrderItemIds(orderItemIds: readonly string[], tx?: ITransactionContext): Promise<Ticket[]>;
  findByOwnerId(ownerId: string): Promise<Ticket[]>;
  findByEventId(eventId: string): Promise<Ticket[]>;
  findByEventIdUpdatedSince(eventId: string, since: Date): Promise<Ticket[]>;
}
