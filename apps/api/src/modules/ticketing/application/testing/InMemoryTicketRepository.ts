import type { Ticket } from '@/modules/ticketing/domain/entities/Ticket.js';
import type { ITicketRepository } from '@/modules/ticketing/domain/repositories/ITicketRepository.js';

export class InMemoryTicketRepository implements ITicketRepository {
  private readonly items = new Map<string, Ticket>();

  public async saveMany(tickets: readonly Ticket[]): Promise<void> {
    for (const ticket of tickets) {
      this.items.set(ticket.id, ticket);
    }
  }

  public async updateMany(tickets: readonly Ticket[]): Promise<void> {
    for (const ticket of tickets) {
      this.items.set(ticket.id, ticket);
    }
  }

  public async findByIdForUpdate(ticketId: string): Promise<Ticket | null> {
    return this.items.get(ticketId) ?? null;
  }

  public async findByOrderItemIds(orderItemIds: readonly string[]): Promise<Ticket[]> {
    const idSet = new Set(orderItemIds);
    return Array.from(this.items.values()).filter((ticket) => idSet.has(ticket.orderItemId));
  }

  public async findByOwnerId(ownerId: string): Promise<Ticket[]> {
    return Array.from(this.items.values())
      .filter((ticket) => ticket.ownerId === ownerId)
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }

  public async findByEventId(eventId: string): Promise<Ticket[]> {
    return Array.from(this.items.values())
      .filter((ticket) => ticket.eventId === eventId)
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }

  public async findByEventIdUpdatedSince(eventId: string, since: Date): Promise<Ticket[]> {
    const sinceMs = since.getTime();
    return Array.from(this.items.values())
      .filter(
        (ticket) =>
          ticket.eventId === eventId &&
          ((ticket.checkedInAt && ticket.checkedInAt.getTime() >= sinceMs) ||
            ticket.createdAt.getTime() >= sinceMs ||
            ticket.status !== 'ACTIVE'),
      )
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }

  public listAll(): Ticket[] {
    return Array.from(this.items.values());
  }
}
