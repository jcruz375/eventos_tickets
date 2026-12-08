import { toEventOutput, type IEventOutput } from '@/modules/catalog/application/dtos/types.js';
import type { IObjectStorageService } from '@/modules/catalog/application/ports/IObjectStorageService.js';
import { EventOwnershipError } from '@/modules/catalog/domain/errors/EventOwnershipError.js';
import type { IEventRepository } from '@/modules/catalog/domain/repositories/IEventRepository.js';

export interface IGetEventByIdInput {
  eventId: string;
  organizerId: string;
}

export class GetEventByIdUseCase {
  public constructor(
    private readonly eventRepository: IEventRepository,
    private readonly objectStorage: IObjectStorageService,
  ) {}

  public async execute(input: IGetEventByIdInput): Promise<IEventOutput | null> {
    const event = await this.eventRepository.findById(input.eventId);
    if (!event) {
      return null;
    }
    if (!event.isOwnedBy(input.organizerId)) {
      throw new EventOwnershipError(event.id);
    }

    return toEventOutput(event, (key) => this.objectStorage.getPublicUrl(key));
  }
}
