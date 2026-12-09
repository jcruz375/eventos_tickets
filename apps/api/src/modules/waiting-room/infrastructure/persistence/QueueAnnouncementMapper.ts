import { QueueAnnouncement } from '@/modules/waiting-room/domain/entities/QueueAnnouncement.js';
import type {
  TNewQueueAnnouncementRow,
  TQueueAnnouncementRow,
} from '@/modules/waiting-room/infrastructure/persistence/schema.js';

export class QueueAnnouncementMapper {
  public static toDomain(row: TQueueAnnouncementRow): QueueAnnouncement {
    return QueueAnnouncement.reconstitute(
      {
        eventId: row.eventId,
        authorId: row.authorId,
        message: row.message,
        createdAt: row.createdAt,
      },
      row.id,
    );
  }

  public static toPersistence(entity: QueueAnnouncement): TNewQueueAnnouncementRow {
    return {
      id: entity.id,
      eventId: entity.eventId,
      authorId: entity.authorId,
      message: entity.message,
      createdAt: entity.createdAt,
    };
  }
}
