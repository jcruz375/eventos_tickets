import { sql } from 'drizzle-orm';
import { check, index, integer, jsonb, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';

export const payments = pgTable(
  'payments',
  {
    id: uuid('id').primaryKey(),
    orderId: uuid('order_id').notNull(),
    method: text('method').notNull(),
    status: text('status').notNull(),
    amountCents: integer('amount_cents').notNull(),
    externalId: text('external_id').unique(),
    failureReason: text('failure_reason'),
    metadataJson: jsonb('metadata_json').$type<Record<string, unknown>>().notNull().default({}),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('idx_payments_order_id').on(table.orderId),
    check('chk_payments_method', sql`${table.method} IN ('PIX', 'CARD')`),
    check(
      'chk_payments_status',
      sql`${table.status} IN ('PENDING', 'APPROVED', 'FAILED', 'REFUNDED')`,
    ),
    check('chk_payments_amount_cents', sql`${table.amountCents} >= 0`),
  ],
);

export type TPaymentRow = typeof payments.$inferSelect;
export type TNewPaymentRow = typeof payments.$inferInsert;
