import { and, asc, eq, inArray } from 'drizzle-orm';
import type { Sector } from '@/modules/catalog/domain/entities/Sector.js';
import type { ISectorRepository } from '@/modules/catalog/domain/repositories/ISectorRepository.js';
import { sectors } from './schema.js';
import { SectorMapper } from './SectorMapper.js';
import type { ITransactionContext } from '@/shared/application/IUnitOfWork.js';
import type { TDrizzleDb } from '@/shared/infrastructure/database/db.js';

function resolveExecutor(db: TDrizzleDb, tx?: ITransactionContext): TDrizzleDb {
  return (tx?.client as TDrizzleDb | undefined) ?? db;
}

export class DrizzleSectorRepository implements ISectorRepository {
  public constructor(private readonly db: TDrizzleDb) {}

  public async save(sector: Sector, tx?: ITransactionContext): Promise<void> {
    const executor = resolveExecutor(this.db, tx);
    await executor.insert(sectors).values(SectorMapper.toPersistence(sector));
  }

  public async update(sector: Sector, tx?: ITransactionContext): Promise<void> {
    const executor = resolveExecutor(this.db, tx);
    const row = SectorMapper.toPersistence(sector);
    await executor
      .update(sectors)
      .set({
        name: row.name,
        capacity: row.capacity,
        halfPriceRatio: row.halfPriceRatio,
        halfPriceQuota: row.halfPriceQuota,
        halfPriceReservedCount: row.halfPriceReservedCount,
        halfPriceSoldCount: row.halfPriceSoldCount,
        svgShapeJson: row.svgShapeJson,
        gridConfigJson: row.gridConfigJson,
      })
      .where(eq(sectors.id, sector.id));
  }

  public async delete(sectorId: string, tx?: ITransactionContext): Promise<void> {
    const executor = resolveExecutor(this.db, tx);
    await executor.delete(sectors).where(eq(sectors.id, sectorId));
  }

  public async findById(id: string, tx?: ITransactionContext): Promise<Sector | null> {
    const executor = resolveExecutor(this.db, tx);
    const rows = await executor.select().from(sectors).where(eq(sectors.id, id)).limit(1);
    const row = rows[0];
    return row ? SectorMapper.toDomain(row) : null;
  }

  public async findByIds(ids: readonly string[]): Promise<Sector[]> {
    if (ids.length === 0) {
      return [];
    }
    const rows = await this.db
      .select()
      .from(sectors)
      .where(inArray(sectors.id, [...ids]));
    return rows.map(SectorMapper.toDomain);
  }

  public async findByEventId(eventId: string, tx?: ITransactionContext): Promise<Sector[]> {
    const executor = resolveExecutor(this.db, tx);
    const rows = await executor
      .select()
      .from(sectors)
      .where(eq(sectors.eventId, eventId))
      .orderBy(asc(sectors.name));
    return rows.map(SectorMapper.toDomain);
  }

  public async findByEventIds(eventIds: readonly string[]): Promise<Sector[]> {
    if (eventIds.length === 0) {
      return [];
    }
    const rows = await this.db
      .select()
      .from(sectors)
      .where(inArray(sectors.eventId, [...eventIds]))
      .orderBy(asc(sectors.name));
    return rows.map(SectorMapper.toDomain);
  }

  public async findByIdsForUpdate(
    sectorIds: readonly string[],
    tx: ITransactionContext,
  ): Promise<Sector[]> {
    if (sectorIds.length === 0) {
      return [];
    }
    const executor = resolveExecutor(this.db, tx);
    const rows = await executor
      .select()
      .from(sectors)
      .where(inArray(sectors.id, [...sectorIds]))
      .orderBy(asc(sectors.id))
      .for('update');
    return rows.map(SectorMapper.toDomain);
  }

  public async findByEventIdAndName(
    eventId: string,
    name: string,
    tx?: ITransactionContext,
  ): Promise<Sector | null> {
    const executor = resolveExecutor(this.db, tx);
    const rows = await executor
      .select()
      .from(sectors)
      .where(and(eq(sectors.eventId, eventId), eq(sectors.name, name)))
      .limit(1);
    const row = rows[0];
    return row ? SectorMapper.toDomain(row) : null;
  }
}
