import type { Order } from '@/modules/ticketing/domain/entities/Order.js';
import type { IOrderRepository } from '@/modules/ticketing/domain/repositories/IOrderRepository.js';

export class InMemoryOrderRepository implements IOrderRepository {
  private readonly items = new Map<string, Order>();

  public async save(order: Order): Promise<void> {
    this.items.set(order.id, order);
  }

  public async update(order: Order): Promise<void> {
    this.items.set(order.id, order);
  }

  public async findById(id: string): Promise<Order | null> {
    return this.items.get(id) ?? null;
  }

  public async findByIdForUpdate(id: string): Promise<Order | null> {
    return this.items.get(id) ?? null;
  }

  public async findActiveByEventAndBuyer(eventId: string, buyerId: string): Promise<Order | null> {
    const matching = Array.from(this.items.values())
      .filter(
        (order) =>
          order.eventId === eventId && order.buyerId === buyerId && order.status === 'RESERVED',
      )
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());

    return matching[0] ?? null;
  }

  public async findByBuyerId(buyerId: string): Promise<Order[]> {
    return Array.from(this.items.values())
      .filter((order) => order.buyerId === buyerId)
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }

  public async findByEventId(eventId: string): Promise<Order[]> {
    return Array.from(this.items.values())
      .filter((order) => order.eventId === eventId)
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }

  public async findExpiredReservationIds(now: Date, limit: number): Promise<string[]> {
    return Array.from(this.items.values())
      .filter((order) => order.status === 'RESERVED' && order.expiresAt.getTime() <= now.getTime())
      .sort((a, b) => a.expiresAt.getTime() - b.expiresAt.getTime())
      .slice(0, limit)
      .map((order) => order.id);
  }

  public listAll(): Order[] {
    return Array.from(this.items.values());
  }
}
