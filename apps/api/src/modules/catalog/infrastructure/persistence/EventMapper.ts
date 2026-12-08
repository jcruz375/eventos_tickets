import type { TEventStatus } from '@/modules/catalog/domain/constants.js';
import { Event } from '@/modules/catalog/domain/entities/Event.js';
import { EventSlug } from '@/modules/catalog/domain/value-objects/EventSlug.js';
import type { TEventRow, TNewEventRow } from './schema.js';

export class EventMapper {
  public static toDomain(row: TEventRow): Event {
    return Event.reconstitute(
      {
        organizerId: row.organizerId,
        title: row.title,
        slug: EventSlug.reconstitute(row.slug),
        description: row.description,
        venueName: row.venueName,
        status: row.status as TEventStatus,
        coverImageKey: row.coverImageKey,
        mapLayout: row.mapLayoutJson,
        salesOpenAt: row.salesOpenAt,
        startsAt: row.startsAt,
        maxTicketsPerCpf: row.maxTicketsPerCpf,
        transferCutoffHours: row.transferCutoffHours,
        reservationTtlSeconds: row.reservationTtlSeconds,
        maxConcurrentBuyers: row.maxConcurrentBuyers,
        createdAt: row.createdAt,
      },
      row.id,
    );
  }

  public static toPersistence(event: Event): TNewEventRow {
    return {
      id: event.id,
      organizerId: event.organizerId,
      title: event.title,
      slug: event.slug.value,
      description: event.description,
      venueName: event.venueName,
      status: event.status,
      coverImageKey: event.coverImageKey,
      mapLayoutJson: event.mapLayout,
      salesOpenAt: event.salesOpenAt,
      startsAt: event.startsAt,
      maxTicketsPerCpf: event.maxTicketsPerCpf,
      transferCutoffHours: event.transferCutoffHours,
      reservationTtlSeconds: event.reservationTtlSeconds,
      maxConcurrentBuyers: event.maxConcurrentBuyers,
      createdAt: event.createdAt,
    };
  }
}
