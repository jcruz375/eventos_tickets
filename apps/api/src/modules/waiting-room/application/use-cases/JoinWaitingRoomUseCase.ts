import type {
  IJoinWaitingRoomInput,
  IQueueStatusOutput,
} from '@/modules/waiting-room/application/dtos/types.js';
import type { IWaitingRoomStore } from '@/modules/waiting-room/application/ports/IWaitingRoomStore.js';
import type { GetQueueStatusUseCase } from '@/modules/waiting-room/application/use-cases/GetQueueStatusUseCase.js';
import type { IClock } from '@/shared/application/IClock.js';

export class JoinWaitingRoomUseCase {
  public constructor(
    private readonly waitingRoomStore: IWaitingRoomStore,
    private readonly getQueueStatus: GetQueueStatusUseCase,
    private readonly clock: IClock,
  ) {}

  public async execute(input: IJoinWaitingRoomInput): Promise<IQueueStatusOutput> {
    const isOpened = await this.waitingRoomStore.isQueueOpened(input.eventId);

    if (!isOpened) {
      await this.waitingRoomStore.addWaitingRoomMember(input.eventId, input.userId);
    } else {
      const existingPass = await this.waitingRoomStore.getQueuePass(input.eventId, input.userId);
      const existingPosition = await this.waitingRoomStore.getQueuePosition(
        input.eventId,
        input.userId,
      );

      if (!existingPass && existingPosition === null) {
        const seededCount = await this.waitingRoomStore.getSeededCount(input.eventId);
        const score = seededCount + this.clock.now().getTime();
        await this.waitingRoomStore.enqueueLatecomer(input.eventId, input.userId, score);
      }
    }

    return this.getQueueStatus.execute({
      eventId: input.eventId,
      userId: input.userId,
    });
  }
}
