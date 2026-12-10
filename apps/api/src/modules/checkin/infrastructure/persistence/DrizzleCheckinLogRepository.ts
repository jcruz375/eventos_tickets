import { and, desc, eq } from 'drizzle-orm';
import type { CheckinLog } from '@/modules/checkin/domain/entities/CheckinLog.js';
import type { ICheckinLogRepository } from '@/modules/checkin/domain/repositories/ICheckinLogRepository.js';
import { CheckinLogMapper } from './CheckinLogMapper.js';
import { checkinLogs } from './schema.js';
import type { ITransactionContext } from '@/shared/application/IUnitOfWork.js';
import type { TDrizzleDb } from '@/shared/infrastructure/database/db.js';

function resolveExecutor(db: TDrizzleDb, tx?: ITransactionContext): TDrizzleDb {
  return (tx?.client as TDrizzleDb | undefined) ?? db;
}

export class DrizzleCheckinLogRepository implements ICheckinLogRepository {
  public constructor(private readonly db: TDrizzleDb) {}

  public async findByClientScanId(
    clientScanId: string,
    tx?: ITransactionContext,
  ): Promise<CheckinLog | null> {
    const executor = resolveExecutor(this.db, tx);
    const rows = await executor
      .select()
      .from(checkinLogs)
      .where(eq(checkinLogs.clientScanId, clientScanId))
      .limit(1);
    const row = rows[0];
    return row ? CheckinLogMapper.toDomain(row) : null;
  }

  public async save(log: CheckinLog, tx?: ITransactionContext): Promise<void> {
    const executor = resolveExecutor(this.db, tx);
    await executor.insert(checkinLogs).values(CheckinLogMapper.toPersistence(log));
  }

  public async findConflictsByEventId(eventId: string, limit: number = 50): Promise<CheckinLog[]> {
    const rows = await this.db
      .select()
      .from(checkinLogs)
      .where(and(eq(checkinLogs.eventId, eventId), eq(checkinLogs.result, 'CONFLICT_OFFLINE')))
      .orderBy(desc(checkinLogs.syncedAt))
      .limit(limit);
    return rows.map(CheckinLogMapper.toDomain);
  }
}
