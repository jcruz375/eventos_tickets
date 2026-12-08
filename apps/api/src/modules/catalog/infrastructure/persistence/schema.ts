import { sql } from 'drizzle-orm';
import {
  boolean,
  check,
  index,
  integer,
  jsonb,
  numeric,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';
import type { IGridConfig, IMapLayout, ISvgShape } from '@/modules/catalog/domain/types.js';

export const events = pgTable(
  'events',
  {
    id: uuid('id').primaryKey(),
    organizerId: uuid('organizer_id').notNull(),
    title: text('title').notNull(),
    slug: text('slug').notNull().unique(),
    description: text('description'),
    venueName: text('venue_name').notNull(),
    status: text('status').notNull(),
    coverImageKey: text('cover_image_key'),
    mapLayoutJson: jsonb('map_layout_json').$type<IMapLayout>().notNull(),
    salesOpenAt: timestamp('sales_open_at', { withTimezone: true }).notNull(),
    startsAt: timestamp('starts_at', { withTimezone: true }).notNull(),
    maxTicketsPerCpf: integer('max_tickets_per_cpf').notNull().default(4),
    transferCutoffHours: integer('transfer_cutoff_hours').notNull().default(2),
    reservationTtlSeconds: integer('reservation_ttl_seconds').notNull().default(600),
    maxConcurrentBuyers: integer('max_concurrent_buyers').notNull().default(500),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('idx_events_organizer_id').on(table.organizerId),
    index('idx_events_status_starts_at').on(table.status, table.startsAt),
    check('chk_events_dates', sql`${table.startsAt} >= ${table.salesOpenAt}`),
    check(
      'chk_events_max_tickets_per_cpf',
      sql`${table.maxTicketsPerCpf} >= 1 AND ${table.maxTicketsPerCpf} <= 20`,
    ),
    check('chk_events_transfer_cutoff', sql`${table.transferCutoffHours} >= 0`),
    check(
      'chk_events_reservation_ttl',
      sql`${table.reservationTtlSeconds} >= 60 AND ${table.reservationTtlSeconds} <= 3600`,
    ),
    check('chk_events_max_concurrent_buyers', sql`${table.maxConcurrentBuyers} >= 1`),
  ],
);

export const sectors = pgTable(
  'sectors',
  {
    id: uuid('id').primaryKey(),
    eventId: uuid('event_id')
      .notNull()
      .references(() => events.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    kind: text('kind').notNull(),
    capacity: integer('capacity').notNull(),
    halfPriceRatio: numeric('half_price_ratio', { precision: 4, scale: 2 })
      .notNull()
      .default('0.40'),
    halfPriceQuota: integer('half_price_quota').notNull(),
    halfPriceReservedCount: integer('half_price_reserved_count').notNull().default(0),
    halfPriceSoldCount: integer('half_price_sold_count').notNull().default(0),
    svgShapeJson: jsonb('svg_shape_json').$type<ISvgShape>().notNull(),
    gridConfigJson: jsonb('grid_config_json').$type<IGridConfig | null>(),
  },
  (table) => [
    index('idx_sectors_event_id').on(table.eventId),
    uniqueIndex('uq_sectors_event_name').on(table.eventId, table.name),
    check('chk_sectors_kind', sql`${table.kind} IN ('GENERAL_ADMISSION', 'SEATED')`),
    check('chk_sectors_capacity', sql`${table.capacity} >= 1`),
    check(
      'chk_sectors_half_price_ratio',
      sql`${table.halfPriceRatio} >= 0 AND ${table.halfPriceRatio} <= 1`,
    ),
    check(
      'chk_sectors_half_price_quota',
      sql`${table.halfPriceQuota} >= 0 AND ${table.halfPriceQuota} <= ${table.capacity}`,
    ),
    check(
      'chk_sectors_half_price_counts',
      sql`${table.halfPriceReservedCount} >= 0 AND ${table.halfPriceSoldCount} >= 0 AND ${table.halfPriceReservedCount} + ${table.halfPriceSoldCount} <= ${table.halfPriceQuota}`,
    ),
  ],
);

export const seats = pgTable(
  'seats',
  {
    id: uuid('id').primaryKey(),
    sectorId: uuid('sector_id')
      .notNull()
      .references(() => sectors.id, { onDelete: 'cascade' }),
    rowLabel: text('row_label').notNull(),
    colNumber: integer('col_number').notNull(),
    code: text('code').notNull(),
    status: text('status').notNull(),
    isBlocked: boolean('is_blocked').notNull().default(false),
  },
  (table) => [
    index('idx_seats_sector_id').on(table.sectorId),
    uniqueIndex('uq_seats_sector_code').on(table.sectorId, table.code),
    uniqueIndex('uq_seats_sector_row_col').on(table.sectorId, table.rowLabel, table.colNumber),
    check('chk_seats_col_number', sql`${table.colNumber} >= 1`),
    check('chk_seats_status', sql`${table.status} IN ('AVAILABLE', 'RESERVED', 'SOLD', 'BLOCKED')`),
  ],
);

export const ticketBatches = pgTable(
  'ticket_batches',
  {
    id: uuid('id').primaryKey(),
    sectorId: uuid('sector_id')
      .notNull()
      .references(() => sectors.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    sortOrder: integer('sort_order').notNull(),
    priceCents: integer('price_cents').notNull(),
    capacity: integer('capacity').notNull(),
    reservedCount: integer('reserved_count').notNull().default(0),
    soldCount: integer('sold_count').notNull().default(0),
    status: text('status').notNull(),
    startsAt: timestamp('starts_at', { withTimezone: true }),
    endsAt: timestamp('ends_at', { withTimezone: true }),
  },
  (table) => [
    index('idx_ticket_batches_sector_id').on(table.sectorId),
    uniqueIndex('uq_ticket_batches_sector_sort_order').on(table.sectorId, table.sortOrder),
    check('chk_ticket_batches_sort_order', sql`${table.sortOrder} >= 1`),
    check('chk_ticket_batches_price_cents', sql`${table.priceCents} >= 0`),
    check('chk_ticket_batches_capacity', sql`${table.capacity} >= 1`),
    check(
      'chk_ticket_batches_counts',
      sql`${table.reservedCount} >= 0 AND ${table.soldCount} >= 0 AND ${table.reservedCount} + ${table.soldCount} <= ${table.capacity}`,
    ),
    check(
      'chk_ticket_batches_dates',
      sql`${table.startsAt} IS NULL OR ${table.endsAt} IS NULL OR ${table.endsAt} > ${table.startsAt}`,
    ),
  ],
);

export type TEventRow = typeof events.$inferSelect;
export type TNewEventRow = typeof events.$inferInsert;
export type TSectorRow = typeof sectors.$inferSelect;
export type TNewSectorRow = typeof sectors.$inferInsert;
export type TSeatRow = typeof seats.$inferSelect;
export type TNewSeatRow = typeof seats.$inferInsert;
export type TTicketBatchRow = typeof ticketBatches.$inferSelect;
export type TNewTicketBatchRow = typeof ticketBatches.$inferInsert;
