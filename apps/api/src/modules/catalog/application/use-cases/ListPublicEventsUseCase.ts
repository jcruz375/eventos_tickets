import {
  toEventOutput,
  type IEventConnectionOutput,
  type IListPublicEventsInput,
} from '@/modules/catalog/application/dtos/types.js';
import type { IObjectStorageService } from '@/modules/catalog/application/ports/IObjectStorageService.js';
import { PUBLIC_EVENT_STATUSES } from '@/modules/catalog/domain/constants.js';
import type { IEventRepository } from '@/modules/catalog/domain/repositories/IEventRepository.js';

const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 12;
const MAX_LIMIT = 50;

export class ListPublicEventsUseCase {
  public constructor(
    private readonly eventRepository: IEventRepository,
    private readonly objectStorage: IObjectStorageService,
  ) {}

  public async execute(input: IListPublicEventsInput = {}): Promise<IEventConnectionOutput> {
    const page = Math.max(DEFAULT_PAGE, Math.trunc(input.page ?? DEFAULT_PAGE));
    const limit = Math.min(MAX_LIMIT, Math.max(1, Math.trunc(input.limit ?? DEFAULT_LIMIT)));

    const result = await this.eventRepository.findPublicPaginated({
      search: input.search,
      statuses: PUBLIC_EVENT_STATUSES,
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
