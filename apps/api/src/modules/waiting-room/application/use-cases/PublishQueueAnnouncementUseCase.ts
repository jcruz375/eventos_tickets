import {
  toQueueAnnouncementOutput,
  type IPublishQueueAnnouncementInput,
  type IQueueAnnouncementOutput,
} from '@/modules/waiting-room/application/dtos/types.js';
import { QueueAnnouncement } from '@/modules/waiting-room/domain/entities/QueueAnnouncement.js';
import type { IQueueAnnouncementRepository } from '@/modules/waiting-room/domain/repositories/IQueueAnnouncementRepository.js';
import type { IClock } from '@/shared/application/IClock.js';

export class PublishQueueAnnouncementUseCase {
  public constructor(
    private readonly announcementRepository: IQueueAnnouncementRepository,
    private readonly clock: IClock,
  ) {}

  public async execute(input: IPublishQueueAnnouncementInput): Promise<IQueueAnnouncementOutput> {
    const announcement = QueueAnnouncement.create({
      eventId: input.eventId,
      authorId: input.authorId,
      message: input.message,
      createdAt: this.clock.now(),
    });

    await this.announcementRepository.save(announcement);

    return toQueueAnnouncementOutput(announcement);
  }
}
