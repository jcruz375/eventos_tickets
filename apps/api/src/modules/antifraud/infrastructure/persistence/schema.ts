import { check, index, integer, jsonb, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';

export const fraudSignals = pgTable(
  'fraud_signals',
  {
    id: uuid('id').primaryKey(),
    orderId: uuid('order_id').notNull(),
    userId: uuid('user_id').notNull(),
    eventId: uuid('event_id').notNull(),
    signalType: text('signal_type').notNull(),
    score: integer('score').notNull(),
    detailsJson: jsonb('details_json').$type<Record<string, unknown>>().notNull().default({}),
    status: text('status').notNull().default('OPEN'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    reviewedAt: timestamp('reviewed_at', { withTimezone: true }),
    reviewedBy: uuid('reviewed_by'),
  },
  (table) => [
    index('idx_fraud_signals_event_status').on(table.eventId, table.status, table.createdAt),
    index('idx_fraud_signals_order_id').on(table.orderId),
    check('chk_fraud_signals_score', sql`${table.score} >= 0 AND ${table.score} <= 100`),
    check(
      'chk_fraud_signals_status',
      sql`${table.status} IN ('OPEN', 'REVIEWED', 'DISMISSED', 'CANCELLED')`,
    ),
  ],
);
