import { asc, eq, inArray } from 'drizzle-orm';
import type { TicketBatch } from '@/modules/catalog/domain/entities/TicketBatch.js';
import type { ITicketBatchRepository } from '@/modules/catalog/domain/repositories/ITicketBatchRepository.js';
import { ticketBatches } from './schema.js';
import { TicketBatchMapper } from './TicketBatchMapper.js';
import type { ITransactionContext } from '@/shared/application/IUnitOfWork.js';
import type { TDrizzleDb } from '@/shared/infrastructure/database/db.js';

function resolveExecutor(db: TDrizzleDb, tx?: ITransactionContext): TDrizzleDb {
  return (tx?.client as TDrizzleDb | undefined) ?? db;
}

export class DrizzleTicketBatchRepository implements ITicketBatchRepository {
  public constructor(private readonly db: TDrizzleDb) {}

  public async save(batch: TicketBatch, tx?: ITransactionContext): Promise<void> {
    const executor = resolveExecutor(this.db, tx);
    await executor.insert(ticketBatches).values(TicketBatchMapper.toPersistence(batch));
  }

  public async update(batch: TicketBatch, tx?: ITransactionContext): Promise<void> {
    const executor = resolveExecutor(this.db, tx);
    const row = TicketBatchMapper.toPersistence(batch);
    await executor
      .update(ticketBatches)
      .set({
        name: row.name,
        sortOrder: row.sortOrder,
        priceCents: row.priceCents,
        capacity: row.capacity,
        reservedCount: row.reservedCount,
        soldCount: row.soldCount,
        status: row.status,
        startsAt: row.startsAt,
        endsAt: row.endsAt,
      })
      .where(eq(ticketBatches.id, batch.id));
  }

  public async delete(batchId: string, tx?: ITransactionContext): Promise<void> {
    const executor = resolveExecutor(this.db, tx);
    await executor.delete(ticketBatches).where(eq(ticketBatches.id, batchId));
  }

  public async findById(id: string, tx?: ITransactionContext): Promise<TicketBatch | null> {
    const executor = resolveExecutor(this.db, tx);
    const rows = await executor
      .select()
      .from(ticketBatches)
      .where(eq(ticketBatches.id, id))
      .limit(1);
    const row = rows[0];
    return row ? TicketBatchMapper.toDomain(row) : null;
  }

  public async findBySectorId(sectorId: string, tx?: ITransactionContext): Promise<TicketBatch[]> {
    const executor = resolveExecutor(this.db, tx);
    const rows = await executor
      .select()
      .from(ticketBatches)
      .where(eq(ticketBatches.sectorId, sectorId))
      .orderBy(asc(ticketBatches.sortOrder));
    return rows.map(TicketBatchMapper.toDomain);
  }

  public async findBySectorIds(sectorIds: readonly string[]): Promise<TicketBatch[]> {
    if (sectorIds.length === 0) {
      return [];
    }
    const rows = await this.db
      .select()
      .from(ticketBatches)
      .where(inArray(ticketBatches.sectorId, [...sectorIds]))
      .orderBy(asc(ticketBatches.sortOrder));
    return rows.map(TicketBatchMapper.toDomain);
  }

  public async findBySectorIdsForUpdate(
    sectorIds: readonly string[],
    tx: ITransactionContext,
  ): Promise<TicketBatch[]> {
    if (sectorIds.length === 0) {
      return [];
    }
    const executor = resolveExecutor(this.db, tx);
    const rows = await executor
      .select()
      .from(ticketBatches)
      .where(inArray(ticketBatches.sectorId, [...sectorIds]))
      .orderBy(asc(ticketBatches.id))
      .for('update');
    return rows.map(TicketBatchMapper.toDomain);
  }

  public async findAllScheduledOrActive(tx?: ITransactionContext): Promise<TicketBatch[]> {
    const executor = resolveExecutor(this.db, tx);
    const rows = await executor
      .select()
      .from(ticketBatches)
      .where(inArray(ticketBatches.status, ['SCHEDULED', 'ACTIVE']))
      .orderBy(asc(ticketBatches.sectorId), asc(ticketBatches.sortOrder));
    return rows.map(TicketBatchMapper.toDomain);
  }
}
