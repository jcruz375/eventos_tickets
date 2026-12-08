import type {
  IApplyInventoryUpdatesInput,
  IEventReservationPolicy,
  ILockedBatchState,
  ILockedSeatState,
  ILockedSectorState,
} from '@/modules/catalog/index.js';
import type { ITransactionContext } from '@/shared/application/IUnitOfWork.js';

export type {
  IApplyInventoryUpdatesInput,
  IEventReservationPolicy,
  ILockedBatchState,
  ILockedSeatState,
  ILockedSectorState,
};

export interface ITicketingCatalogPort {
  findEventReservationPolicy(
    eventId: string,
    tx?: ITransactionContext,
  ): Promise<IEventReservationPolicy | null>;
  lockBatchesBySectorIdsForUpdate(
    sectorIds: readonly string[],
    tx: ITransactionContext,
  ): Promise<ILockedBatchState[]>;
  lockSectorsByIdsForUpdate(
    sectorIds: readonly string[],
    tx: ITransactionContext,
  ): Promise<ILockedSectorState[]>;
  lockSeatsByIdsForUpdate(
    seatIds: readonly string[],
    tx: ITransactionContext,
  ): Promise<ILockedSeatState[]>;
  applyInventoryUpdates(
    params: IApplyInventoryUpdatesInput,
    tx: ITransactionContext,
  ): Promise<void>;
}
