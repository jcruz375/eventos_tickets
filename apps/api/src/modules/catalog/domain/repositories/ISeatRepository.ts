import type { Seat } from '@/modules/catalog/domain/entities/Seat.js';
import type { ITransactionContext } from '@/shared/application/IUnitOfWork.js';

export interface ISeatRepository {
  replaceSectorSeats(sectorId: string, seats: Seat[], tx?: ITransactionContext): Promise<void>;
  findBySectorId(sectorId: string, tx?: ITransactionContext): Promise<Seat[]>;
  findBySectorIds(sectorIds: readonly string[]): Promise<Seat[]>;
  hasLockedSeats(sectorId: string, tx?: ITransactionContext): Promise<boolean>;
}
