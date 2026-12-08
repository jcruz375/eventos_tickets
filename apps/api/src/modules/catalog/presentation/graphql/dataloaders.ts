import DataLoader from 'dataloader';
import type {
  ISeatOutput,
  ISectorOutput,
  ITicketBatchOutput,
} from '@/modules/catalog/application/dtos/types.js';

export interface ICatalogLoaderFacade {
  findSectorsByEventIds(eventIds: readonly string[]): Promise<ISectorOutput[]>;
  findBatchesBySectorIds(sectorIds: readonly string[]): Promise<ITicketBatchOutput[]>;
  findSeatsBySectorIds(sectorIds: readonly string[]): Promise<ISeatOutput[]>;
}

export interface ICatalogLoaders {
  sectorsByEventId: DataLoader<string, ISectorOutput[]>;
  batchesBySectorId: DataLoader<string, ITicketBatchOutput[]>;
  seatsBySectorId: DataLoader<string, ISeatOutput[]>;
}

function groupByKey<TItem>(
  keys: readonly string[],
  items: readonly TItem[],
  getKey: (item: TItem) => string,
): TItem[][] {
  const map = new Map<string, TItem[]>();
  for (const item of items) {
    const key = getKey(item);
    const list = map.get(key);
    if (list) {
      list.push(item);
    } else {
      map.set(key, [item]);
    }
  }
  return keys.map((key) => map.get(key) ?? []);
}

export function createCatalogLoaders(facade: ICatalogLoaderFacade): ICatalogLoaders {
  return {
    sectorsByEventId: new DataLoader<string, ISectorOutput[]>(async (eventIds) => {
      const sectors = await facade.findSectorsByEventIds(eventIds);
      return groupByKey(eventIds, sectors, (sector) => sector.eventId);
    }),
    batchesBySectorId: new DataLoader<string, ITicketBatchOutput[]>(async (sectorIds) => {
      const batches = await facade.findBatchesBySectorIds(sectorIds);
      return groupByKey(sectorIds, batches, (batch) => batch.sectorId);
    }),
    seatsBySectorId: new DataLoader<string, ISeatOutput[]>(async (sectorIds) => {
      const seats = await facade.findSeatsBySectorIds(sectorIds);
      return groupByKey(sectorIds, seats, (seat) => seat.sectorId);
    }),
  };
}
