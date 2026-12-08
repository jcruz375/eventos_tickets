import {
  toTicketBatchOutput,
  type ITicketBatchOutput,
  type IUpdateTicketBatchInput,
} from '@/modules/catalog/application/dtos/types.js';
import { BatchCapacityExceededError } from '@/modules/catalog/domain/errors/BatchCapacityExceededError.js';
import { BatchNotFoundError } from '@/modules/catalog/domain/errors/BatchNotFoundError.js';
import { BatchSortOrderConflictError } from '@/modules/catalog/domain/errors/BatchSortOrderConflictError.js';
import { EventNotFoundError } from '@/modules/catalog/domain/errors/EventNotFoundError.js';
import { EventOwnershipError } from '@/modules/catalog/domain/errors/EventOwnershipError.js';
import { SectorNotFoundError } from '@/modules/catalog/domain/errors/SectorNotFoundError.js';
import type { IEventRepository } from '@/modules/catalog/domain/repositories/IEventRepository.js';
import type { ISectorRepository } from '@/modules/catalog/domain/repositories/ISectorRepository.js';
import type { ITicketBatchRepository } from '@/modules/catalog/domain/repositories/ITicketBatchRepository.js';

export class UpdateTicketBatchUseCase {
  public constructor(
    private readonly eventRepository: IEventRepository,
    private readonly sectorRepository: ISectorRepository,
    private readonly batchRepository: ITicketBatchRepository,
  ) {}

  public async execute(input: IUpdateTicketBatchInput): Promise<ITicketBatchOutput> {
    const batch = await this.batchRepository.findById(input.batchId);
    if (!batch) {
      throw new BatchNotFoundError(input.batchId);
    }

    const sector = await this.sectorRepository.findById(batch.sectorId);
    if (!sector) {
      throw new SectorNotFoundError(batch.sectorId);
    }

    const event = await this.eventRepository.findById(sector.eventId);
    if (!event) {
      throw new EventNotFoundError(sector.eventId);
    }
    if (!event.isOwnedBy(input.organizerId)) {
      throw new EventOwnershipError(event.id);
    }

    batch.update({
      name: input.name,
      sortOrder: input.sortOrder,
      priceCents: input.priceCents,
      capacity: input.capacity,
      startsAt: input.startsAt,
      endsAt: input.endsAt,
    });

    const siblingBatches = (await this.batchRepository.findBySectorId(sector.id)).filter(
      (item) => item.id !== batch.id,
    );
    if (siblingBatches.some((item) => item.sortOrder === batch.sortOrder)) {
      throw new BatchSortOrderConflictError(batch.sortOrder);
    }

    const totalCapacity =
      siblingBatches.reduce((acc, item) => acc + item.capacity, 0) + batch.capacity;
    if (totalCapacity > sector.capacity) {
      throw new BatchCapacityExceededError(sector.capacity, totalCapacity);
    }

    await this.batchRepository.update(batch);
    return toTicketBatchOutput(batch);
  }
}
