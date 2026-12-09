import { and, asc, desc, eq, ilike, inArray, or, sql } from 'drizzle-orm';
import type { Event } from '@/modules/catalog/domain/entities/Event.js';
import type {
  IEventRepository,
  IFindOrganizerEventsParams,
  IFindPublicEventsParams,
  IPaginatedEventsResult,
} from '@/modules/catalog/domain/repositories/IEventRepository.js';
import { EventMapper } from './EventMapper.js';
import { events } from './schema.js';
import type { ITransactionContext } from '@/shared/application/IUnitOfWork.js';
import type { TDrizzleDb } from '@/shared/infrastructure/database/db.js';

function resolveExecutor(db: TDrizzleDb, tx?: ITransactionContext): TDrizzleDb {
  return (tx?.client as TDrizzleDb | undefined) ?? db;
}

export class DrizzleEventRepository implements IEventRepository {
  public constructor(private readonly db: TDrizzleDb) {}

  public async save(event: Event, tx?: ITransactionContext): Promise<void> {
    const executor = resolveExecutor(this.db, tx);
    await executor.insert(events).values(EventMapper.toPersistence(event));
  }

  public async update(event: Event, tx?: ITransactionContext): Promise<void> {
    const executor = resolveExecutor(this.db, tx);
    const row = EventMapper.toPersistence(event);
    await executor
      .update(events)
      .set({
        title: row.title,
        slug: row.slug,
        description: row.description,
        venueName: row.venueName,
        status: row.status,
        coverImageKey: row.coverImageKey,
        mapLayoutJson: row.mapLayoutJson,
        salesOpenAt: row.salesOpenAt,
        startsAt: row.startsAt,
        maxTicketsPerCpf: row.maxTicketsPerCpf,
        transferCutoffHours: row.transferCutoffHours,
        reservationTtlSeconds: row.reservationTtlSeconds,
        maxConcurrentBuyers: row.maxConcurrentBuyers,
      })
      .where(eq(events.id, event.id));
  }

  public async findById(id: string, tx?: ITransactionContext): Promise<Event | null> {
    const executor = resolveExecutor(this.db, tx);
    const rows = await executor.select().from(events).where(eq(events.id, id)).limit(1);
    const row = rows[0];
    return row ? EventMapper.toDomain(row) : null;
  }

  public async findByIds(ids: readonly string[]): Promise<Event[]> {
    if (ids.length === 0) {
      return [];
    }
    const rows = await this.db
      .select()
      .from(events)
      .where(inArray(events.id, [...ids]));
    return rows.map(EventMapper.toDomain);
  }

  public async findBySlug(slug: string, tx?: ITransactionContext): Promise<Event | null> {
    const executor = resolveExecutor(this.db, tx);
    const rows = await executor.select().from(events).where(eq(events.slug, slug)).limit(1);
    const row = rows[0];
    return row ? EventMapper.toDomain(row) : null;
  }

  public async findPublicPaginated(
    params: IFindPublicEventsParams,
  ): Promise<IPaginatedEventsResult> {
    const offset = (params.page - 1) * params.limit;
    const statusCondition = inArray(events.status, [...params.statuses]);
    const searchTerm = params.search?.trim();
    const whereClause = searchTerm
      ? and(
          statusCondition,
          or(ilike(events.title, `%${searchTerm}%`), ilike(events.venueName, `%${searchTerm}%`)),
        )
      : statusCondition;

    const [rows, countRows] = await Promise.all([
      this.db
        .select()
        .from(events)
        .where(whereClause)
        .orderBy(asc(events.startsAt), desc(events.createdAt))
        .limit(params.limit)
        .offset(offset),
      this.db
        .select({ count: sql<number>`count(*)::int` })
        .from(events)
        .where(whereClause),
    ]);

    return {
      items: rows.map(EventMapper.toDomain),
      total: countRows[0]?.count ?? 0,
    };
  }

  public async findByOrganizerPaginated(
    params: IFindOrganizerEventsParams,
  ): Promise<IPaginatedEventsResult> {
    const offset = (params.page - 1) * params.limit;
    const whereClause = eq(events.organizerId, params.organizerId);

    const [rows, countRows] = await Promise.all([
      this.db
        .select()
        .from(events)
        .where(whereClause)
        .orderBy(desc(events.createdAt))
        .limit(params.limit)
        .offset(offset),
      this.db
        .select({ count: sql<number>`count(*)::int` })
        .from(events)
        .where(whereClause),
    ]);

    return {
      items: rows.map(EventMapper.toDomain),
      total: countRows[0]?.count ?? 0,
    };
  }
}
