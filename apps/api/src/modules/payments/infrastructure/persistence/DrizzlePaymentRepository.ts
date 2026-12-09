import { and, desc, eq, inArray } from 'drizzle-orm';
import type { Payment } from '@/modules/payments/domain/entities/Payment.js';
import type { IPaymentRepository } from '@/modules/payments/domain/repositories/IPaymentRepository.js';
import { PaymentMapper } from './PaymentMapper.js';
import { payments } from './schema.js';
import type { ITransactionContext } from '@/shared/application/IUnitOfWork.js';
import type { TDrizzleDb } from '@/shared/infrastructure/database/db.js';

function resolveExecutor(db: TDrizzleDb, tx?: ITransactionContext): TDrizzleDb {
  return (tx?.client as TDrizzleDb | undefined) ?? db;
}

export class DrizzlePaymentRepository implements IPaymentRepository {
  public constructor(private readonly db: TDrizzleDb) {}

  public async save(payment: Payment, tx?: ITransactionContext): Promise<void> {
    const executor = resolveExecutor(this.db, tx);
    await executor.insert(payments).values(PaymentMapper.toPersistence(payment));
  }

  public async update(payment: Payment, tx?: ITransactionContext): Promise<void> {
    const executor = resolveExecutor(this.db, tx);
    const row = PaymentMapper.toPersistence(payment);
    await executor
      .update(payments)
      .set({
        status: row.status,
        externalId: row.externalId,
        failureReason: row.failureReason,
        metadataJson: row.metadataJson,
        updatedAt: row.updatedAt,
      })
      .where(eq(payments.id, payment.id));
  }

  public async findById(id: string, tx?: ITransactionContext): Promise<Payment | null> {
    const executor = resolveExecutor(this.db, tx);
    const rows = await executor.select().from(payments).where(eq(payments.id, id)).limit(1);
    const row = rows[0];
    return row ? PaymentMapper.toDomain(row) : null;
  }

  public async findByExternalIdForUpdate(
    externalId: string,
    tx: ITransactionContext,
  ): Promise<Payment | null> {
    const executor = resolveExecutor(this.db, tx);
    const rows = await executor
      .select()
      .from(payments)
      .where(eq(payments.externalId, externalId))
      .limit(1)
      .for('update');
    const row = rows[0];
    return row ? PaymentMapper.toDomain(row) : null;
  }

  public async findLatestByOrderId(
    orderId: string,
    tx?: ITransactionContext,
  ): Promise<Payment | null> {
    const executor = resolveExecutor(this.db, tx);
    const rows = await executor
      .select()
      .from(payments)
      .where(eq(payments.orderId, orderId))
      .orderBy(desc(payments.createdAt))
      .limit(1);
    const row = rows[0];
    return row ? PaymentMapper.toDomain(row) : null;
  }

  public async findApprovedByOrderIdForUpdate(
    orderId: string,
    tx: ITransactionContext,
  ): Promise<Payment | null> {
    const executor = resolveExecutor(this.db, tx);
    const rows = await executor
      .select()
      .from(payments)
      .where(and(eq(payments.orderId, orderId), eq(payments.status, 'APPROVED')))
      .orderBy(desc(payments.createdAt))
      .limit(1)
      .for('update');
    const row = rows[0];
    return row ? PaymentMapper.toDomain(row) : null;
  }

  public async findLatestByOrderIds(orderIds: readonly string[]): Promise<Payment[]> {
    if (orderIds.length === 0) {
      return [];
    }
    const rows = await this.db
      .select()
      .from(payments)
      .where(inArray(payments.orderId, [...orderIds]))
      .orderBy(desc(payments.createdAt));

    const latestByOrder = new Map<string, Payment>();
    for (const row of rows) {
      if (!latestByOrder.has(row.orderId)) {
        latestByOrder.set(row.orderId, PaymentMapper.toDomain(row));
      }
    }
    return Array.from(latestByOrder.values());
  }
}
