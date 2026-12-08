import {
  toTicketBatchOutput,
  type ICreateTicketBatchInput,
  type ITicketBatchOutput,
} from '@/modules/catalog/application/dtos/types.js';
import { TicketBatch } from '@/modules/catalog/domain/entities/TicketBatch.js';
import { BatchCapacityExceededError } from '@/modules/catalog/domain/errors/BatchCapacityExceededError.js';
import { BatchSortOrderConflictError } from '@/modules/catalog/domain/errors/BatchSortOrderConflictError.js';
import { EventNotFoundError } from '@/modules/catalog/domain/errors/EventNotFoundError.js';
import { EventOwnershipError } from '@/modules/catalog/domain/errors/EventOwnershipError.js';
import { SectorNotFoundError } from '@/modules/catalog/domain/errors/SectorNotFoundError.js';
import type { IEventRepository } from '@/modules/catalog/domain/repositories/IEventRepository.js';
import type { ISectorRepository } from '@/modules/catalog/domain/repositories/ISectorRepository.js';
import type { ITicketBatchRepository } from '@/modules/catalog/domain/repositories/ITicketBatchRepository.js';

export class CreateTicketBatchUseCase {
  public constructor(
    private readonly eventRepository: IEventRepository,
    private readonly sectorRepository: ISectorRepository,
    private readonly batchRepository: ITicketBatchRepository,
  ) {}

  public async execute(input: ICreateTicketBatchInput): Promise<ITicketBatchOutput> {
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

    const batch = TicketBatch.create({
      sectorId: sector.id,
      name: input.name,
      sortOrder: input.sortOrder,
      priceCents: input.priceCents,
      capacity: input.capacity,
      startsAt: input.startsAt,
      endsAt: input.endsAt,
    });

    const existingBatches = await this.batchRepository.findBySectorId(sector.id);
    if (existingBatches.some((existing) => existing.sortOrder === batch.sortOrder)) {
      throw new BatchSortOrderConflictError(batch.sortOrder);
    }

    const totalCapacity =
      existingBatches.reduce((acc, existing) => acc + existing.capacity, 0) + batch.capacity;
    if (totalCapacity > sector.capacity) {
      throw new BatchCapacityExceededError(sector.capacity, totalCapacity);
    }

    await this.batchRepository.save(batch);
    return toTicketBatchOutput(batch);
  }
}
