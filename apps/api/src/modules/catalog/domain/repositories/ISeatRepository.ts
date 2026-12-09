import type { TSeatStatus } from '@/modules/catalog/domain/constants.js';
import type { Seat } from '@/modules/catalog/domain/entities/Seat.js';
import type { ITransactionContext } from '@/shared/application/IUnitOfWork.js';

export interface ISeatRepository {
  replaceSectorSeats(sectorId: string, seats: Seat[], tx?: ITransactionContext): Promise<void>;
  findBySectorId(sectorId: string, tx?: ITransactionContext): Promise<Seat[]>;
  findByIds(ids: readonly string[]): Promise<Seat[]>;
  findBySectorIds(sectorIds: readonly string[]): Promise<Seat[]>;
  findByIdsForUpdate(seatIds: readonly string[], tx: ITransactionContext): Promise<Seat[]>;
  updateStatuses(
    seatIds: readonly string[],
    status: TSeatStatus,
    tx?: ITransactionContext,
  ): Promise<void>;
  hasLockedSeats(sectorId: string, tx?: ITransactionContext): Promise<boolean>;
}
