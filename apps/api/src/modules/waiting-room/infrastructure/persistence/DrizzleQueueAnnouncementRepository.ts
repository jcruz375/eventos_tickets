import { desc, eq } from 'drizzle-orm';
import type { QueueAnnouncement } from '@/modules/waiting-room/domain/entities/QueueAnnouncement.js';
import type { IQueueAnnouncementRepository } from '@/modules/waiting-room/domain/repositories/IQueueAnnouncementRepository.js';
import { QueueAnnouncementMapper } from '@/modules/waiting-room/infrastructure/persistence/QueueAnnouncementMapper.js';
import { queueAnnouncements } from '@/modules/waiting-room/infrastructure/persistence/schema.js';
import type { createDb } from '@/shared/infrastructure/database/db.js';

export class DrizzleQueueAnnouncementRepository implements IQueueAnnouncementRepository {
  public constructor(private readonly db: ReturnType<typeof createDb>) {}

  public async save(announcement: QueueAnnouncement): Promise<void> {
    await this.db
      .insert(queueAnnouncements)
      .values(QueueAnnouncementMapper.toPersistence(announcement));
  }

  public async findByEventId(eventId: string, limit = 20): Promise<QueueAnnouncement[]> {
    const rows = await this.db
      .select()
      .from(queueAnnouncements)
      .where(eq(queueAnnouncements.eventId, eventId))
      .orderBy(desc(queueAnnouncements.createdAt))
      .limit(limit);

    return rows.map((row) => QueueAnnouncementMapper.toDomain(row));
  }
}
