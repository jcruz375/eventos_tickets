import {
  toQueueAnnouncementOutput,
  type IListQueueAnnouncementsInput,
  type IQueueAnnouncementOutput,
} from '@/modules/waiting-room/application/dtos/types.js';
import type { IQueueAnnouncementRepository } from '@/modules/waiting-room/domain/repositories/IQueueAnnouncementRepository.js';

export class ListQueueAnnouncementsUseCase {
  public constructor(private readonly announcementRepository: IQueueAnnouncementRepository) {}

  public async execute(input: IListQueueAnnouncementsInput): Promise<IQueueAnnouncementOutput[]> {
    const announcements = await this.announcementRepository.findByEventId(
      input.eventId,
      input.limit ?? 20,
    );
    return announcements.map(toQueueAnnouncementOutput);
  }
}
