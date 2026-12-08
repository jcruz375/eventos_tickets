import {
  toSectorOutput,
  type ISectorOutput,
  type IUpdateSectorInput,
} from '@/modules/catalog/application/dtos/types.js';
import { BatchCapacityExceededError } from '@/modules/catalog/domain/errors/BatchCapacityExceededError.js';
import { EventNotFoundError } from '@/modules/catalog/domain/errors/EventNotFoundError.js';
import { EventOwnershipError } from '@/modules/catalog/domain/errors/EventOwnershipError.js';
import { SectorNameAlreadyInUseError } from '@/modules/catalog/domain/errors/SectorNameAlreadyInUseError.js';
import { SectorNotFoundError } from '@/modules/catalog/domain/errors/SectorNotFoundError.js';
import type { IEventRepository } from '@/modules/catalog/domain/repositories/IEventRepository.js';
import type { ISectorRepository } from '@/modules/catalog/domain/repositories/ISectorRepository.js';
import type { ITicketBatchRepository } from '@/modules/catalog/domain/repositories/ITicketBatchRepository.js';

export class UpdateSectorUseCase {
  public constructor(
    private readonly eventRepository: IEventRepository,
    private readonly sectorRepository: ISectorRepository,
    private readonly batchRepository: ITicketBatchRepository,
  ) {}

  public async execute(input: IUpdateSectorInput): Promise<ISectorOutput> {
    const sector = await this.sectorRepository.findById(input.sectorId);
    if (!sector) {
      throw new SectorNotFoundError(input.sectorId);
    }

    const event = await this.eventRepository.findById(sector.eventId);
    if (!event) {
      throw new EventNotFoundError(sector.eventId);
    }
    if (!event.isOwnedBy(input.organizerId)) {
      throw new EventOwnershipError(event.id);
    }

    const previousName = sector.name;
    sector.update({
      name: input.name,
      capacity: input.capacity,
      halfPriceRatio: input.halfPriceRatio,
      svgShape: input.svgShape,
    });

    if (sector.name !== previousName) {
      const existing = await this.sectorRepository.findByEventIdAndName(event.id, sector.name);
      if (existing && existing.id !== sector.id) {
        throw new SectorNameAlreadyInUseError(sector.name);
      }
    }

    const batches = await this.batchRepository.findBySectorId(sector.id);
    const totalBatchCapacity = batches.reduce((acc, batch) => acc + batch.capacity, 0);
    if (totalBatchCapacity > sector.capacity) {
      throw new BatchCapacityExceededError(sector.capacity, totalBatchCapacity);
    }

    await this.sectorRepository.update(sector);
    return toSectorOutput(sector);
  }
}
