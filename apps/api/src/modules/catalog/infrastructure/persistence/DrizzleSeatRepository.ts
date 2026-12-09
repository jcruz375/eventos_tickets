import { and, asc, eq, inArray } from 'drizzle-orm';
import type { TSeatStatus } from '@/modules/catalog/domain/constants.js';
import type { Seat } from '@/modules/catalog/domain/entities/Seat.js';
import type { ISeatRepository } from '@/modules/catalog/domain/repositories/ISeatRepository.js';
import { seats } from './schema.js';
import { SeatMapper } from './SeatMapper.js';
import type { ITransactionContext } from '@/shared/application/IUnitOfWork.js';
import type { TDrizzleDb } from '@/shared/infrastructure/database/db.js';

function resolveExecutor(db: TDrizzleDb, tx?: ITransactionContext): TDrizzleDb {
  return (tx?.client as TDrizzleDb | undefined) ?? db;
}

export class DrizzleSeatRepository implements ISeatRepository {
  public constructor(private readonly db: TDrizzleDb) {}

  public async replaceSectorSeats(
    sectorId: string,
    nextSeats: Seat[],
    tx?: ITransactionContext,
  ): Promise<void> {
    const executor = resolveExecutor(this.db, tx);
    await executor.delete(seats).where(eq(seats.sectorId, sectorId));
    if (nextSeats.length > 0) {
      await executor.insert(seats).values(nextSeats.map(SeatMapper.toPersistence));
    }
  }

  public async findBySectorId(sectorId: string, tx?: ITransactionContext): Promise<Seat[]> {
    const executor = resolveExecutor(this.db, tx);
    const rows = await executor
      .select()
      .from(seats)
      .where(eq(seats.sectorId, sectorId))
      .orderBy(asc(seats.rowLabel), asc(seats.colNumber));
    return rows.map(SeatMapper.toDomain);
  }

  public async findByIds(ids: readonly string[]): Promise<Seat[]> {
    if (ids.length === 0) {
      return [];
    }
    const rows = await this.db
      .select()
      .from(seats)
      .where(inArray(seats.id, [...ids]))
      .orderBy(asc(seats.rowLabel), asc(seats.colNumber));
    return rows.map(SeatMapper.toDomain);
  }

  public async findBySectorIds(sectorIds: readonly string[]): Promise<Seat[]> {
    if (sectorIds.length === 0) {
      return [];
    }
    const rows = await this.db
      .select()
      .from(seats)
      .where(inArray(seats.sectorId, [...sectorIds]))
      .orderBy(asc(seats.rowLabel), asc(seats.colNumber));
    return rows.map(SeatMapper.toDomain);
  }

  public async findByIdsForUpdate(
    seatIds: readonly string[],
    tx: ITransactionContext,
  ): Promise<Seat[]> {
    if (seatIds.length === 0) {
      return [];
    }
    const executor = resolveExecutor(this.db, tx);
    const rows = await executor
      .select()
      .from(seats)
      .where(inArray(seats.id, [...seatIds]))
      .orderBy(asc(seats.id))
      .for('update');
    return rows.map(SeatMapper.toDomain);
  }

  public async updateStatuses(
    seatIds: readonly string[],
    status: TSeatStatus,
    tx?: ITransactionContext,
  ): Promise<void> {
    if (seatIds.length === 0) {
      return;
    }
    const executor = resolveExecutor(this.db, tx);
    await executor
      .update(seats)
      .set({ status })
      .where(inArray(seats.id, [...seatIds]));
  }

  public async hasLockedSeats(sectorId: string, tx?: ITransactionContext): Promise<boolean> {
    const executor = resolveExecutor(this.db, tx);
    const rows = await executor
      .select({ id: seats.id })
      .from(seats)
      .where(and(eq(seats.sectorId, sectorId), inArray(seats.status, ['RESERVED', 'SOLD'])))
      .limit(1);
    return rows.length > 0;
  }
}
