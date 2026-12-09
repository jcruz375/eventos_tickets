import type { Order } from '@/modules/ticketing/domain/entities/Order.js';
import type { ITransactionContext } from '@/shared/application/IUnitOfWork.js';

export interface IOrderRepository {
  save(order: Order, tx?: ITransactionContext): Promise<void>;
  update(order: Order, tx?: ITransactionContext): Promise<void>;
  findById(id: string, tx?: ITransactionContext): Promise<Order | null>;
  findByIdForUpdate(id: string, tx: ITransactionContext): Promise<Order | null>;
  findActiveByEventAndBuyer(eventId: string, buyerId: string): Promise<Order | null>;
  findByBuyerId(buyerId: string): Promise<Order[]>;
  findByEventId(eventId: string): Promise<Order[]>;
  findExpiredReservationIds(now: Date, limit: number, tx?: ITransactionContext): Promise<string[]>;
}
