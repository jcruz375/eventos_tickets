import type { QueueAnnouncement } from '@/modules/waiting-room/domain/entities/QueueAnnouncement.js';

export interface IQueueAnnouncementRepository {
  save(announcement: QueueAnnouncement): Promise<void>;
  findByEventId(eventId: string, limit?: number): Promise<QueueAnnouncement[]>;
}
