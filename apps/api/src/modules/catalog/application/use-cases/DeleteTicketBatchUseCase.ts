import { BatchNotFoundError } from '@/modules/catalog/domain/errors/BatchNotFoundError.js';
import { EventNotFoundError } from '@/modules/catalog/domain/errors/EventNotFoundError.js';
import { EventOwnershipError } from '@/modules/catalog/domain/errors/EventOwnershipError.js';
import { InvalidBatchConfigError } from '@/modules/catalog/domain/errors/InvalidBatchConfigError.js';
import { SectorNotFoundError } from '@/modules/catalog/domain/errors/SectorNotFoundError.js';
import type { IEventRepository } from '@/modules/catalog/domain/repositories/IEventRepository.js';
import type { ISectorRepository } from '@/modules/catalog/domain/repositories/ISectorRepository.js';
import type { ITicketBatchRepository } from '@/modules/catalog/domain/repositories/ITicketBatchRepository.js';

export interface IDeleteTicketBatchInput {
  batchId: string;
  organizerId: string;
}

export class DeleteTicketBatchUseCase {
  public constructor(
    private readonly eventRepository: IEventRepository,
    private readonly sectorRepository: ISectorRepository,
    private readonly batchRepository: ITicketBatchRepository,
  ) {}

  public async execute(input: IDeleteTicketBatchInput): Promise<boolean> {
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

    if (batch.reservedCount + batch.soldCount > 0) {
      throw new InvalidBatchConfigError(
        'Não é possível excluir um lote que já possui ingressos reservados ou vendidos.',
      );
    }

    await this.batchRepository.delete(batch.id);
    return true;
  }
}
