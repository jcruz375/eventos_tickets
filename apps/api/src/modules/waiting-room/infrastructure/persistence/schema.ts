import { index, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';

export const queueAnnouncements = pgTable(
  'queue_announcements',
  {
    id: uuid('id').primaryKey(),
    eventId: uuid('event_id').notNull(),
    authorId: uuid('author_id').notNull(),
    message: text('message').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index('idx_queue_announcements_event_created').on(table.eventId, table.createdAt)],
);

export type TQueueAnnouncementRow = typeof queueAnnouncements.$inferSelect;
export type TNewQueueAnnouncementRow = typeof queueAnnouncements.$inferInsert;
