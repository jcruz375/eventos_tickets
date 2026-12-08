import { sql } from 'drizzle-orm';
import { check, index, integer, jsonb, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';

export const outboxEvents = pgTable(
  'outbox_events',
  {
    id: uuid('id').primaryKey(),
    aggregateType: text('aggregate_type').notNull(),
    aggregateId: uuid('aggregate_id').notNull(),
    eventType: text('event_type').notNull(),
    payloadJson: jsonb('payload_json').$type<Record<string, unknown>>().notNull(),
    traceContextJson: jsonb('trace_context_json').$type<Record<string, string> | null>(),
    status: text('status').notNull().default('PENDING'),
    retryCount: integer('retry_count').notNull().default(0),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    publishedAt: timestamp('published_at', { withTimezone: true }),
  },
  (table) => [
    index('idx_outbox_pending')
      .on(table.createdAt)
      .where(sql`${table.status} = 'PENDING'`),
    check('chk_outbox_events_status', sql`${table.status} IN ('PENDING', 'PUBLISHED', 'FAILED')`),
    check('chk_outbox_events_retry_count', sql`${table.retryCount} >= 0`),
  ],
);

export type TOutboxEventRow = typeof outboxEvents.$inferSelect;
export type TNewOutboxEventRow = typeof outboxEvents.$inferInsert;
