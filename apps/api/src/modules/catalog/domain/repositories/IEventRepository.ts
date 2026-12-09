import type { TEventStatus } from '@/modules/catalog/domain/constants.js';
import type { Event } from '@/modules/catalog/domain/entities/Event.js';
import type { ITransactionContext } from '@/shared/application/IUnitOfWork.js';

export interface IPaginatedEventsResult {
  items: Event[];
  total: number;
}

export interface IFindPublicEventsParams {
  search?: string;
  statuses: readonly TEventStatus[];
  page: number;
  limit: number;
}

export interface IFindOrganizerEventsParams {
  organizerId: string;
  page: number;
  limit: number;
}

export interface IEventRepository {
  save(event: Event, tx?: ITransactionContext): Promise<void>;
  update(event: Event, tx?: ITransactionContext): Promise<void>;
  findById(id: string, tx?: ITransactionContext): Promise<Event | null>;
  findByIds(ids: readonly string[]): Promise<Event[]>;
  findBySlug(slug: string, tx?: ITransactionContext): Promise<Event | null>;
  findPublicPaginated(params: IFindPublicEventsParams): Promise<IPaginatedEventsResult>;
  findByOrganizerPaginated(params: IFindOrganizerEventsParams): Promise<IPaginatedEventsResult>;
}
