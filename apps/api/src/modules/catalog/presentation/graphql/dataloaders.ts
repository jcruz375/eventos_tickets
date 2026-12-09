import DataLoader from 'dataloader';
import type {
  IEventOutput,
  ISeatOutput,
  ISectorOutput,
  ITicketBatchOutput,
} from '@/modules/catalog/application/dtos/types.js';

export interface ICatalogLoaderFacade {
  findEventsByIds(eventIds: readonly string[]): Promise<IEventOutput[]>;
  findSectorsByIds(sectorIds: readonly string[]): Promise<ISectorOutput[]>;
  findSeatsByIds(seatIds: readonly string[]): Promise<ISeatOutput[]>;
  findSectorsByEventIds(eventIds: readonly string[]): Promise<ISectorOutput[]>;
  findBatchesBySectorIds(sectorIds: readonly string[]): Promise<ITicketBatchOutput[]>;
  findSeatsBySectorIds(sectorIds: readonly string[]): Promise<ISeatOutput[]>;
}

export interface ICatalogLoaders {
  eventById: DataLoader<string, IEventOutput | null>;
  sectorById: DataLoader<string, ISectorOutput | null>;
  seatById: DataLoader<string, ISeatOutput | null>;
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
    eventById: new DataLoader<string, IEventOutput | null>(async (eventIds) => {
      const items = await facade.findEventsByIds(eventIds);
      const map = new Map(items.map((item) => [item.id, item]));
      return eventIds.map((id) => map.get(id) ?? null);
    }),
    sectorById: new DataLoader<string, ISectorOutput | null>(async (sectorIds) => {
      const items = await facade.findSectorsByIds(sectorIds);
      const map = new Map(items.map((item) => [item.id, item]));
      return sectorIds.map((id) => map.get(id) ?? null);
    }),
    seatById: new DataLoader<string, ISeatOutput | null>(async (seatIds) => {
      const items = await facade.findSeatsByIds(seatIds);
      const map = new Map(items.map((item) => [item.id, item]));
      return seatIds.map((id) => map.get(id) ?? null);
    }),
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
