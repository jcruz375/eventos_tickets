import type { TicketBatch } from '@/modules/catalog/domain/entities/TicketBatch.js';
import type { ITransactionContext } from '@/shared/application/IUnitOfWork.js';

export interface ITicketBatchRepository {
  save(batch: TicketBatch, tx?: ITransactionContext): Promise<void>;
  update(batch: TicketBatch, tx?: ITransactionContext): Promise<void>;
  delete(batchId: string, tx?: ITransactionContext): Promise<void>;
  findById(id: string, tx?: ITransactionContext): Promise<TicketBatch | null>;
  findBySectorId(sectorId: string, tx?: ITransactionContext): Promise<TicketBatch[]>;
  findBySectorIds(sectorIds: readonly string[]): Promise<TicketBatch[]>;
  findBySectorIdsForUpdate(
    sectorIds: readonly string[],
    tx: ITransactionContext,
  ): Promise<TicketBatch[]>;
  findAllScheduledOrActive(tx?: ITransactionContext): Promise<TicketBatch[]>;
}
