import type { IEventOutput, ISectorOutput } from '@/modules/catalog/application/dtos/types.js';

export interface ICheckinCatalogPort {
  findEventsByIds(eventIds: readonly string[]): Promise<IEventOutput[]>;
  findSectorsByIds(sectorIds: readonly string[]): Promise<ISectorOutput[]>;
}
