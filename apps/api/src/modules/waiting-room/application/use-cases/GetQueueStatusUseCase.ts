import {
  toQueueAnnouncementOutput,
  type IGetQueueStatusInput,
  type IQueueStatusOutput,
} from '@/modules/waiting-room/application/dtos/types.js';
import type { IWaitingRoomStore } from '@/modules/waiting-room/application/ports/IWaitingRoomStore.js';
import {
  DEFAULT_ADMISSION_RATE_PER_SECOND,
  QUEUE_PHASE,
} from '@/modules/waiting-room/domain/constants.js';
import type { IQueueAnnouncementRepository } from '@/modules/waiting-room/domain/repositories/IQueueAnnouncementRepository.js';

export class GetQueueStatusUseCase {
  public constructor(
    private readonly waitingRoomStore: IWaitingRoomStore,
    private readonly announcementRepository: IQueueAnnouncementRepository,
  ) {}

  public async execute(input: IGetQueueStatusInput): Promise<IQueueStatusOutput> {
    const [announcements, totalInQueue, queuePassToken] = await Promise.all([
      this.announcementRepository.findByEventId(input.eventId, 20),
      this.waitingRoomStore.getQueueSize(input.eventId),
      this.waitingRoomStore.getQueuePass(input.eventId, input.userId),
    ]);

    const announcementOutputs = announcements.map(toQueueAnnouncementOutput);

    if (queuePassToken) {
      return {
        eventId: input.eventId,
        userId: input.userId,
        phase: QUEUE_PHASE.ADMITTED,
        position: 0,
        totalInQueue,
        etaSeconds: 0,
        queuePassToken,
        announcements: announcementOutputs,
      };
    }

    const position = await this.waitingRoomStore.getQueuePosition(input.eventId, input.userId);
    if (position !== null) {
      const etaSeconds = Math.max(1, Math.ceil(position / DEFAULT_ADMISSION_RATE_PER_SECOND));
      return {
        eventId: input.eventId,
        userId: input.userId,
        phase: QUEUE_PHASE.IN_QUEUE,
        position,
        totalInQueue,
        etaSeconds,
        queuePassToken: null,
        announcements: announcementOutputs,
      };
    }

    const isWaitingMember = await this.waitingRoomStore.isWaitingRoomMember(
      input.eventId,
      input.userId,
    );

    return {
      eventId: input.eventId,
      userId: input.userId,
      phase: isWaitingMember ? QUEUE_PHASE.WAITING_ROOM : QUEUE_PHASE.NOT_JOINED,
      position: null,
      totalInQueue,
      etaSeconds: null,
      queuePassToken: null,
      announcements: announcementOutputs,
    };
  }
}
