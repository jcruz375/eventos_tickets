import type { Sector } from '@/modules/catalog/domain/entities/Sector.js';
import type { ITransactionContext } from '@/shared/application/IUnitOfWork.js';

export interface ISectorRepository {
  save(sector: Sector, tx?: ITransactionContext): Promise<void>;
  update(sector: Sector, tx?: ITransactionContext): Promise<void>;
  delete(sectorId: string, tx?: ITransactionContext): Promise<void>;
  findById(id: string, tx?: ITransactionContext): Promise<Sector | null>;
  findByIds(ids: readonly string[]): Promise<Sector[]>;
  findByEventId(eventId: string, tx?: ITransactionContext): Promise<Sector[]>;
  findByEventIds(eventIds: readonly string[]): Promise<Sector[]>;
  findByIdsForUpdate(sectorIds: readonly string[], tx: ITransactionContext): Promise<Sector[]>;
  findByEventIdAndName(
    eventId: string,
    name: string,
    tx?: ITransactionContext,
  ): Promise<Sector | null>;
}
