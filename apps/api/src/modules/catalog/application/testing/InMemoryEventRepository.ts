import type { Event } from '@/modules/catalog/domain/entities/Event.js';
import type {
  IEventRepository,
  IFindOrganizerEventsParams,
  IFindPublicEventsParams,
  IPaginatedEventsResult,
} from '@/modules/catalog/domain/repositories/IEventRepository.js';

export class InMemoryEventRepository implements IEventRepository {
  private readonly items = new Map<string, Event>();

  public async save(event: Event): Promise<void> {
    this.items.set(event.id, event);
  }

  public async update(event: Event): Promise<void> {
    this.items.set(event.id, event);
  }

  public async findById(id: string): Promise<Event | null> {
    return this.items.get(id) ?? null;
  }

  public async findByIds(ids: readonly string[]): Promise<Event[]> {
    const idSet = new Set(ids);
    return Array.from(this.items.values()).filter((event) => idSet.has(event.id));
  }

  public async findBySlug(slug: string): Promise<Event | null> {
    for (const event of this.items.values()) {
      if (event.slug.value === slug) {
        return event;
      }
    }
    return null;
  }

  public async findPublicPaginated(
    params: IFindPublicEventsParams,
  ): Promise<IPaginatedEventsResult> {
    const search = params.search?.trim().toLowerCase();
    const filtered = Array.from(this.items.values()).filter((event) => {
      if (!params.statuses.includes(event.status)) {
        return false;
      }
      if (!search) {
        return true;
      }
      return (
        event.title.toLowerCase().includes(search) || event.venueName.toLowerCase().includes(search)
      );
    });

    filtered.sort((a, b) => a.startsAt.getTime() - b.startsAt.getTime());
    const start = (params.page - 1) * params.limit;
    return {
      items: filtered.slice(start, start + params.limit),
      total: filtered.length,
    };
  }

  public async findByOrganizerPaginated(
    params: IFindOrganizerEventsParams,
  ): Promise<IPaginatedEventsResult> {
    const filtered = Array.from(this.items.values()).filter(
      (event) => event.organizerId === params.organizerId,
    );
    filtered.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
    const start = (params.page - 1) * params.limit;
    return {
      items: filtered.slice(start, start + params.limit),
      total: filtered.length,
    };
  }
}
