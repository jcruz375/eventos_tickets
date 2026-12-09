import { and, asc, desc, eq, inArray, lte } from 'drizzle-orm';
import type { Order } from '@/modules/ticketing/domain/entities/Order.js';
import type { IOrderRepository } from '@/modules/ticketing/domain/repositories/IOrderRepository.js';
import { OrderMapper } from './OrderMapper.js';
import { orderItems, orders } from './schema.js';
import type { ITransactionContext } from '@/shared/application/IUnitOfWork.js';
import type { TDrizzleDb } from '@/shared/infrastructure/database/db.js';

function resolveExecutor(db: TDrizzleDb, tx?: ITransactionContext): TDrizzleDb {
  return (tx?.client as TDrizzleDb | undefined) ?? db;
}

export class DrizzleOrderRepository implements IOrderRepository {
  public constructor(private readonly db: TDrizzleDb) {}

  public async save(order: Order, tx?: ITransactionContext): Promise<void> {
    const executor = resolveExecutor(this.db, tx);
    const { orderRow, itemRows } = OrderMapper.toPersistence(order);
    await executor.insert(orders).values(orderRow);
    if (itemRows.length > 0) {
      await executor.insert(orderItems).values(itemRows);
    }
  }

  public async update(order: Order, tx?: ITransactionContext): Promise<void> {
    const executor = resolveExecutor(this.db, tx);
    const { orderRow, itemRows } = OrderMapper.toPersistence(order);
    await executor
      .update(orders)
      .set({
        status: orderRow.status,
        fraudStatus: orderRow.fraudStatus,
        totalCents: orderRow.totalCents,
        paidAt: orderRow.paidAt,
        cancelledAt: orderRow.cancelledAt,
      })
      .where(eq(orders.id, order.id));

    for (const item of itemRows) {
      await executor
        .update(orderItems)
        .set({ status: item.status })
        .where(eq(orderItems.id, item.id));
    }
  }

  public async findById(id: string, tx?: ITransactionContext): Promise<Order | null> {
    const executor = resolveExecutor(this.db, tx);
    const orderRows = await executor.select().from(orders).where(eq(orders.id, id)).limit(1);
    const orderRow = orderRows[0];
    if (!orderRow) {
      return null;
    }
    const itemRows = await executor
      .select()
      .from(orderItems)
      .where(eq(orderItems.orderId, orderRow.id));
    return OrderMapper.toDomain(orderRow, itemRows);
  }

  public async findByIdForUpdate(id: string, tx: ITransactionContext): Promise<Order | null> {
    const executor = resolveExecutor(this.db, tx);
    const orderRows = await executor
      .select()
      .from(orders)
      .where(eq(orders.id, id))
      .limit(1)
      .for('update');
    const orderRow = orderRows[0];
    if (!orderRow) {
      return null;
    }
    const itemRows = await executor
      .select()
      .from(orderItems)
      .where(eq(orderItems.orderId, orderRow.id))
      .for('update');
    return OrderMapper.toDomain(orderRow, itemRows);
  }

  public async findByBuyerId(buyerId: string): Promise<Order[]> {
    const orderRows = await this.db
      .select()
      .from(orders)
      .where(eq(orders.buyerId, buyerId))
      .orderBy(desc(orders.createdAt));
    return this.hydrateOrders(orderRows);
  }

  public async findByEventId(eventId: string): Promise<Order[]> {
    const orderRows = await this.db
      .select()
      .from(orders)
      .where(eq(orders.eventId, eventId))
      .orderBy(desc(orders.createdAt));
    return this.hydrateOrders(orderRows);
  }

  private async hydrateOrders(orderRows: (typeof orders.$inferSelect)[]): Promise<Order[]> {
    if (orderRows.length === 0) {
      return [];
    }
    const orderIds = orderRows.map((o) => o.id);
    const allItems = await this.db
      .select()
      .from(orderItems)
      .where(inArray(orderItems.orderId, orderIds));

    const itemsByOrderId = new Map<string, (typeof orderItems.$inferSelect)[]>();
    for (const item of allItems) {
      const list = itemsByOrderId.get(item.orderId) ?? [];
      list.push(item);
      itemsByOrderId.set(item.orderId, list);
    }

    return orderRows.map((row) => OrderMapper.toDomain(row, itemsByOrderId.get(row.id) ?? []));
  }

  public async findActiveByEventAndBuyer(eventId: string, buyerId: string): Promise<Order | null> {
    const orderRows = await this.db
      .select()
      .from(orders)
      .where(
        and(
          eq(orders.eventId, eventId),
          eq(orders.buyerId, buyerId),
          eq(orders.status, 'RESERVED'),
        ),
      )
      .orderBy(desc(orders.createdAt))
      .limit(1);

    const orderRow = orderRows[0];
    if (!orderRow) {
      return null;
    }
    const itemRows = await this.db
      .select()
      .from(orderItems)
      .where(eq(orderItems.orderId, orderRow.id));
    return OrderMapper.toDomain(orderRow, itemRows);
  }

  public async findExpiredReservationIds(
    now: Date,
    limit: number,
    tx?: ITransactionContext,
  ): Promise<string[]> {
    const executor = resolveExecutor(this.db, tx);
    const rows = await executor
      .select({ id: orders.id })
      .from(orders)
      .where(and(eq(orders.status, 'RESERVED'), lte(orders.expiresAt, now)))
      .orderBy(asc(orders.expiresAt))
      .limit(limit)
      .for('update', { skipLocked: true });
    return rows.map((row) => row.id);
  }
}
