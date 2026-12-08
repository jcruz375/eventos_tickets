import { toEventOutput, type IEventOutput } from '@/modules/catalog/application/dtos/types.js';
import type { IObjectStorageService } from '@/modules/catalog/application/ports/IObjectStorageService.js';
import type { IEventRepository } from '@/modules/catalog/domain/repositories/IEventRepository.js';

export interface IGetEventBySlugInput {
  slug: string;
  requesterId?: string | null;
}

export class GetEventBySlugUseCase {
  public constructor(
    private readonly eventRepository: IEventRepository,
    private readonly objectStorage: IObjectStorageService,
  ) {}

  public async execute(input: IGetEventBySlugInput): Promise<IEventOutput | null> {
    const event = await this.eventRepository.findBySlug(input.slug);
    if (!event) {
      return null;
    }

    if (!event.isPublic() && (!input.requesterId || !event.isOwnedBy(input.requesterId))) {
      return null;
    }

    return toEventOutput(event, (key) => this.objectStorage.getPublicUrl(key));
  }
}
