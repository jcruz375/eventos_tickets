import { and, eq } from 'drizzle-orm';
import { EventCpfQuota } from '@/modules/ticketing/domain/entities/EventCpfQuota.js';
import type { IEventCpfQuotaRepository } from '@/modules/ticketing/domain/repositories/IEventCpfQuotaRepository.js';
import { eventCpfQuotas } from './schema.js';
import type { ITransactionContext } from '@/shared/application/IUnitOfWork.js';
import type { TDrizzleDb } from '@/shared/infrastructure/database/db.js';

function resolveExecutor(db: TDrizzleDb, tx?: ITransactionContext): TDrizzleDb {
  return (tx?.client as TDrizzleDb | undefined) ?? db;
}

export class DrizzleEventCpfQuotaRepository implements IEventCpfQuotaRepository {
  public constructor(private readonly db: TDrizzleDb) {}

  public async ensureAndLock(
    eventId: string,
    cpfHash: string,
    tx: ITransactionContext,
  ): Promise<EventCpfQuota> {
    const executor = resolveExecutor(this.db, tx);
    await executor
      .insert(eventCpfQuotas)
      .values({
        eventId,
        cpfHash,
        reservedCount: 0,
        ownedCount: 0,
      })
      .onConflictDoNothing({
        target: [eventCpfQuotas.eventId, eventCpfQuotas.cpfHash],
      });

    const rows = await executor
      .select()
      .from(eventCpfQuotas)
      .where(and(eq(eventCpfQuotas.eventId, eventId), eq(eventCpfQuotas.cpfHash, cpfHash)))
      .limit(1)
      .for('update');

    const row = rows[0];
    if (!row) {
      return new EventCpfQuota({
        eventId,
        cpfHash,
        reservedCount: 0,
        ownedCount: 0,
      });
    }

    return new EventCpfQuota({
      eventId: row.eventId,
      cpfHash: row.cpfHash,
      reservedCount: row.reservedCount,
      ownedCount: row.ownedCount,
    });
  }

  public async save(quota: EventCpfQuota, tx?: ITransactionContext): Promise<void> {
    const executor = resolveExecutor(this.db, tx);
    await executor
      .update(eventCpfQuotas)
      .set({
        reservedCount: quota.reservedCount,
        ownedCount: quota.ownedCount,
      })
      .where(
        and(eq(eventCpfQuotas.eventId, quota.eventId), eq(eventCpfQuotas.cpfHash, quota.cpfHash)),
      );
  }
}
