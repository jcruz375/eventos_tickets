import type { QueueAnnouncement } from '@/modules/waiting-room/domain/entities/QueueAnnouncement.js';
import type { IQueueAnnouncementRepository } from '@/modules/waiting-room/domain/repositories/IQueueAnnouncementRepository.js';

export class InMemoryQueueAnnouncementRepository implements IQueueAnnouncementRepository {
  private readonly items: QueueAnnouncement[] = [];

  public async save(announcement: QueueAnnouncement): Promise<void> {
    this.items.push(announcement);
  }

  public async findByEventId(eventId: string, limit = 20): Promise<QueueAnnouncement[]> {
    return this.items
      .filter((item) => item.eventId === eventId)
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
      .slice(0, limit);
  }
}
