import { toEventOutput, type IEventOutput } from '@/modules/catalog/application/dtos/types.js';
import type { IObjectStorageService } from '@/modules/catalog/application/ports/IObjectStorageService.js';
import { EventCannotBePublishedError } from '@/modules/catalog/domain/errors/EventCannotBePublishedError.js';
import { EventNotFoundError } from '@/modules/catalog/domain/errors/EventNotFoundError.js';
import { EventOwnershipError } from '@/modules/catalog/domain/errors/EventOwnershipError.js';
import type { IEventRepository } from '@/modules/catalog/domain/repositories/IEventRepository.js';
import type { ISectorRepository } from '@/modules/catalog/domain/repositories/ISectorRepository.js';
import type { ITicketBatchRepository } from '@/modules/catalog/domain/repositories/ITicketBatchRepository.js';

export interface IPublishEventInput {
  eventId: string;
  organizerId: string;
}

export class PublishEventUseCase {
  public constructor(
    private readonly eventRepository: IEventRepository,
    private readonly sectorRepository: ISectorRepository,
    private readonly batchRepository: ITicketBatchRepository,
    private readonly objectStorage: IObjectStorageService,
  ) {}

  public async execute(input: IPublishEventInput): Promise<IEventOutput> {
    const event = await this.eventRepository.findById(input.eventId);
    if (!event) {
      throw new EventNotFoundError(input.eventId);
    }
    if (!event.isOwnedBy(input.organizerId)) {
      throw new EventOwnershipError(event.id);
    }

    const sectors = await this.sectorRepository.findByEventId(event.id);
    if (sectors.length === 0) {
      throw new EventCannotBePublishedError(
        'O evento precisa ter ao menos 1 setor cadastrado antes de ser publicado.',
      );
    }

    for (const sector of sectors) {
      if (sector.kind === 'SEATED' && !sector.gridConfig) {
        throw new EventCannotBePublishedError(
          `O setor numerado "${sector.name}" precisa ter a grade de assentos gerada antes da publicação.`,
          { sectorId: sector.id },
        );
      }
    }

    const batches = await this.batchRepository.findBySectorIds(sectors.map((s) => s.id));
    if (batches.length === 0) {
      throw new EventCannotBePublishedError(
        'O evento precisa ter ao menos 1 lote de ingressos cadastrado antes de ser publicado.',
      );
    }

    event.publish();
    await this.eventRepository.update(event);
    return toEventOutput(event, (key) => this.objectStorage.getPublicUrl(key));
  }
}
