import {
  toEventOutput,
  type IEventOutput,
  type IUpdateEventInput,
} from '@/modules/catalog/application/dtos/types.js';
import type { IObjectStorageService } from '@/modules/catalog/application/ports/IObjectStorageService.js';
import { EventNotFoundError } from '@/modules/catalog/domain/errors/EventNotFoundError.js';
import { EventOwnershipError } from '@/modules/catalog/domain/errors/EventOwnershipError.js';
import { EventSlugAlreadyInUseError } from '@/modules/catalog/domain/errors/EventSlugAlreadyInUseError.js';
import type { IEventRepository } from '@/modules/catalog/domain/repositories/IEventRepository.js';

export class UpdateEventUseCase {
  public constructor(
    private readonly eventRepository: IEventRepository,
    private readonly objectStorage: IObjectStorageService,
  ) {}

  public async execute(input: IUpdateEventInput): Promise<IEventOutput> {
    const event = await this.eventRepository.findById(input.eventId);
    if (!event) {
      throw new EventNotFoundError(input.eventId);
    }
    if (!event.isOwnedBy(input.organizerId)) {
      throw new EventOwnershipError(event.id);
    }

    const previousSlug = event.slug.value;
    event.update({
      title: input.title,
      slug: input.slug,
      description: input.description,
      venueName: input.venueName,
      coverImageKey: input.coverImageKey,
      mapLayout: input.mapLayout,
      salesOpenAt: input.salesOpenAt,
      startsAt: input.startsAt,
      maxTicketsPerCpf: input.maxTicketsPerCpf,
      transferCutoffHours: input.transferCutoffHours,
      reservationTtlSeconds: input.reservationTtlSeconds,
      maxConcurrentBuyers: input.maxConcurrentBuyers,
    });

    if (event.slug.value !== previousSlug) {
      const existingBySlug = await this.eventRepository.findBySlug(event.slug.value);
      if (existingBySlug && existingBySlug.id !== event.id) {
        throw new EventSlugAlreadyInUseError(event.slug.value);
      }
    }

    await this.eventRepository.update(event);
    return toEventOutput(event, (key) => this.objectStorage.getPublicUrl(key));
  }
}
