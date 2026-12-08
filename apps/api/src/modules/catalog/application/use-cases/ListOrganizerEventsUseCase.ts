import {
  toEventOutput,
  type IEventConnectionOutput,
  type IListOrganizerEventsInput,
} from '@/modules/catalog/application/dtos/types.js';
import type { IObjectStorageService } from '@/modules/catalog/application/ports/IObjectStorageService.js';
import type { IEventRepository } from '@/modules/catalog/domain/repositories/IEventRepository.js';

const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 50;

export class ListOrganizerEventsUseCase {
  public constructor(
    private readonly eventRepository: IEventRepository,
    private readonly objectStorage: IObjectStorageService,
  ) {}

  public async execute(input: IListOrganizerEventsInput): Promise<IEventConnectionOutput> {
    const page = Math.max(DEFAULT_PAGE, Math.trunc(input.page ?? DEFAULT_PAGE));
    const limit = Math.min(MAX_LIMIT, Math.max(1, Math.trunc(input.limit ?? DEFAULT_LIMIT)));

    const result = await this.eventRepository.findByOrganizerPaginated({
      organizerId: input.organizerId,
      page,
      limit,
    });

    const totalPages = Math.max(1, Math.ceil(result.total / limit));
    return {
      items: result.items.map((event) =>
        toEventOutput(event, (key) => this.objectStorage.getPublicUrl(key)),
      ),
      total: result.total,
      page,
      limit,
      totalPages,
    };
  }
}
