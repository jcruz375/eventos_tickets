import { randomUUID } from 'node:crypto';
import { asc, eq, inArray, sql } from 'drizzle-orm';
import type {
  IOutboxRecord,
  IOutboxRepository,
  TOutboxStatus,
} from '@/shared/application/IOutboxRepository.js';
import type { ITransactionContext } from '@/shared/application/IUnitOfWork.js';
import type { IDomainEvent } from '@/shared/domain/IDomainEvent.js';
import type { TDrizzleDb } from '@/shared/infrastructure/database/db.js';
import { outboxEvents, type TOutboxEventRow } from '@/shared/infrastructure/persistence/schema.js';

function resolveExecutor(db: TDrizzleDb, tx?: ITransactionContext): TDrizzleDb {
  return (tx?.client as TDrizzleDb | undefined) ?? db;
}

function mapOutboxRow(row: TOutboxEventRow): IOutboxRecord {
  return {
    id: row.id,
    aggregateType: row.aggregateType,
    aggregateId: row.aggregateId,
    eventType: row.eventType,
    payloadJson: row.payloadJson,
    traceContextJson: row.traceContextJson,
    status: row.status as TOutboxStatus,
    retryCount: row.retryCount,
    createdAt: row.createdAt,
    publishedAt: row.publishedAt,
  };
}

export class DrizzleOutboxRepository implements IOutboxRepository {
  public constructor(private readonly db: TDrizzleDb) {}

  public async save(
    events: readonly IDomainEvent[],
    tx?: ITransactionContext,
    traceContext: Record<string, string> | null = null,
  ): Promise<void> {
    if (events.length === 0) {
      return;
    }

    const executor = resolveExecutor(this.db, tx);
    await executor.insert(outboxEvents).values(
      events.map((event) => ({
        id: randomUUID(),
        aggregateType: event.aggregateType,
        aggregateId: event.aggregateId,
        eventType: event.eventType,
        payloadJson: event.payload,
        traceContextJson: traceContext,
        status: 'PENDING',
        retryCount: 0,
        createdAt: event.occurredAt,
      })),
    );
  }

  public async claimPendingBatch(limit: number, tx: ITransactionContext): Promise<IOutboxRecord[]> {
    const executor = resolveExecutor(this.db, tx);
    const rows = await executor
      .select()
      .from(outboxEvents)
      .where(eq(outboxEvents.status, 'PENDING'))
      .orderBy(asc(outboxEvents.createdAt))
      .limit(limit)
      .for('update', { skipLocked: true });

    return rows.map(mapOutboxRow);
  }

  public async markPublished(
    ids: readonly string[],
    publishedAt: Date,
    tx?: ITransactionContext,
  ): Promise<void> {
    if (ids.length === 0) {
      return;
    }
    const executor = resolveExecutor(this.db, tx);
    await executor
      .update(outboxEvents)
      .set({
        status: 'PUBLISHED',
        publishedAt,
      })
      .where(inArray(outboxEvents.id, [...ids]));
  }

  public async markRetryOrFailed(
    id: string,
    maxRetries: number,
    tx?: ITransactionContext,
  ): Promise<void> {
    const executor = resolveExecutor(this.db, tx);
    await executor
      .update(outboxEvents)
      .set({
        retryCount: sql`${outboxEvents.retryCount} + 1`,
        status: sql`CASE WHEN ${outboxEvents.retryCount} + 1 >= ${maxRetries} THEN 'FAILED' ELSE 'PENDING' END`,
      })
      .where(eq(outboxEvents.id, id));
  }
}
