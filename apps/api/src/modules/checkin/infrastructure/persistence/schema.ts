import { boolean, index, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';

export const checkinLogs = pgTable(
  'checkin_logs',
  {
    id: uuid('id').primaryKey(),
    eventId: uuid('event_id').notNull(),
    ticketId: uuid('ticket_id'),
    staffUserId: uuid('staff_user_id').notNull(),
    gateName: text('gate_name').notNull(),
    result: text('result').notNull(),
    wasOffline: boolean('was_offline').notNull().default(false),
    clientScanId: text('client_scan_id').notNull().unique(),
    scannedAt: timestamp('scanned_at', { withTimezone: true }).notNull(),
    syncedAt: timestamp('synced_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index('idx_checkin_logs_event_result').on(table.eventId, table.result)],
);

export type TCheckinLogRow = typeof checkinLogs.$inferSelect;
export type TNewCheckinLogRow = typeof checkinLogs.$inferInsert;
