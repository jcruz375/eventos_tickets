import { sql } from 'drizzle-orm';
import {
  check,
  index,
  integer,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';

export const orders = pgTable(
  'orders',
  {
    id: uuid('id').primaryKey(),
    eventId: uuid('event_id').notNull(),
    buyerId: uuid('buyer_id').notNull(),
    buyerCpfHash: text('buyer_cpf_hash').notNull(),
    status: text('status').notNull(),
    fraudStatus: text('fraud_status').notNull().default('CLEAR'),
    totalCents: integer('total_cents').notNull(),
    idempotencyKey: text('idempotency_key').unique(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    paidAt: timestamp('paid_at', { withTimezone: true }),
    cancelledAt: timestamp('cancelled_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('idx_orders_expiring')
      .on(table.expiresAt)
      .where(sql`${table.status} = 'RESERVED'`),
    index('idx_orders_event_buyer').on(table.eventId, table.buyerId),
    check(
      'chk_orders_status',
      sql`${table.status} IN ('RESERVED', 'PAID', 'EXPIRED', 'CANCELLED', 'REFUNDED')`,
    ),
    check('chk_orders_fraud_status', sql`${table.fraudStatus} IN ('CLEAR', 'FLAGGED', 'BLOCKED')`),
    check('chk_orders_total_cents', sql`${table.totalCents} >= 0`),
  ],
);

export const orderItems = pgTable(
  'order_items',
  {
    id: uuid('id').primaryKey(),
    orderId: uuid('order_id')
      .notNull()
      .references(() => orders.id, { onDelete: 'cascade' }),
    sectorId: uuid('sector_id').notNull(),
    batchId: uuid('batch_id').notNull(),
    seatId: uuid('seat_id'),
    pricingTier: text('pricing_tier').notNull(),
    unitPriceCents: integer('unit_price_cents').notNull(),
    status: text('status').notNull(),
  },
  (table) => [
    uniqueIndex('uq_active_seat_order_item')
      .on(table.seatId)
      .where(sql`${table.seatId} IS NOT NULL AND ${table.status} IN ('RESERVED', 'SOLD')`),
    index('idx_order_items_order_id').on(table.orderId),
    check('chk_order_items_pricing_tier', sql`${table.pricingTier} IN ('FULL', 'HALF')`),
    check('chk_order_items_unit_price_cents', sql`${table.unitPriceCents} >= 0`),
    check(
      'chk_order_items_status',
      sql`${table.status} IN ('RESERVED', 'SOLD', 'EXPIRED', 'CANCELLED')`,
    ),
  ],
);

export const eventCpfQuotas = pgTable(
  'event_cpf_quotas',
  {
    eventId: uuid('event_id').notNull(),
    cpfHash: text('cpf_hash').notNull(),
    reservedCount: integer('reserved_count').notNull().default(0),
    ownedCount: integer('owned_count').notNull().default(0),
  },
  (table) => [
    primaryKey({ columns: [table.eventId, table.cpfHash] }),
    check(
      'chk_event_cpf_quotas_counts',
      sql`${table.reservedCount} >= 0 AND ${table.ownedCount} >= 0`,
    ),
  ],
);

export const tickets = pgTable(
  'tickets',
  {
    id: uuid('id').primaryKey(),
    orderItemId: uuid('order_item_id')
      .notNull()
      .unique()
      .references(() => orderItems.id, { onDelete: 'restrict' }),
    eventId: uuid('event_id').notNull(),
    sectorId: uuid('sector_id').notNull(),
    seatId: uuid('seat_id'),
    ownerId: uuid('owner_id').notNull(),
    ownerCpfHash: text('owner_cpf_hash').notNull(),
    ownerName: text('owner_name').notNull(),
    pricingTier: text('pricing_tier').notNull(),
    status: text('status').notNull(),
    totpSecretEncrypted: text('totp_secret_encrypted').notNull(),
    transferVersion: integer('transfer_version').notNull().default(1),
    checkedInAt: timestamp('checked_in_at', { withTimezone: true }),
    checkedInGate: text('checked_in_gate'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('idx_tickets_owner_id').on(table.ownerId),
    index('idx_tickets_event_id').on(table.eventId),
    check('chk_tickets_pricing_tier', sql`${table.pricingTier} IN ('FULL', 'HALF')`),
    check(
      'chk_tickets_status',
      sql`${table.status} IN ('ACTIVE', 'CHECKED_IN', 'CANCELLED', 'CONFLICT_FLAGGED')`,
    ),
    check('chk_tickets_transfer_version', sql`${table.transferVersion} >= 1`),
  ],
);

export const ticketTransfers = pgTable(
  'ticket_transfers',
  {
    id: uuid('id').primaryKey(),
    ticketId: uuid('ticket_id')
      .notNull()
      .references(() => tickets.id, { onDelete: 'cascade' }),
    fromUserId: uuid('from_user_id').notNull(),
    toUserId: uuid('to_user_id').notNull(),
    toCpfHash: text('to_cpf_hash').notNull(),
    transferVersion: integer('transfer_version').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index('idx_ticket_transfers_ticket_id').on(table.ticketId)],
);

export type TOrderRow = typeof orders.$inferSelect;
export type TNewOrderRow = typeof orders.$inferInsert;
export type TOrderItemRow = typeof orderItems.$inferSelect;
export type TNewOrderItemRow = typeof orderItems.$inferInsert;
export type TEventCpfQuotaRow = typeof eventCpfQuotas.$inferSelect;
export type TNewEventCpfQuotaRow = typeof eventCpfQuotas.$inferInsert;
export type TTicketRow = typeof tickets.$inferSelect;
export type TNewTicketRow = typeof tickets.$inferInsert;
export type TTicketTransferRow = typeof ticketTransfers.$inferSelect;
export type TNewTicketTransferRow = typeof ticketTransfers.$inferInsert;
