import {
  toEventOutput,
  type ICreateEventInput,
  type IEventOutput,
} from '@/modules/catalog/application/dtos/types.js';
import type { IObjectStorageService } from '@/modules/catalog/application/ports/IObjectStorageService.js';
import { Event } from '@/modules/catalog/domain/entities/Event.js';
import { EventSlugAlreadyInUseError } from '@/modules/catalog/domain/errors/EventSlugAlreadyInUseError.js';
import type { IEventRepository } from '@/modules/catalog/domain/repositories/IEventRepository.js';

export class CreateEventUseCase {
  public constructor(
    private readonly eventRepository: IEventRepository,
    private readonly objectStorage: IObjectStorageService,
  ) {}

  public async execute(input: ICreateEventInput): Promise<IEventOutput> {
    const event = Event.create(input);
    const existing = await this.eventRepository.findBySlug(event.slug.value);
    if (existing) {
      throw new EventSlugAlreadyInUseError(event.slug.value);
    }

    await this.eventRepository.save(event);
    return toEventOutput(event, (key) => this.objectStorage.getPublicUrl(key));
  }
}
