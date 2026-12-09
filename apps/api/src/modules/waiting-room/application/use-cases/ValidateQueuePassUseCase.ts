import type { IValidateQueuePassInput } from '@/modules/waiting-room/application/dtos/types.js';
import type { IWaitingRoomStore } from '@/modules/waiting-room/application/ports/IWaitingRoomStore.js';
import { QueuePassInvalidError } from '@/modules/waiting-room/domain/errors/QueuePassInvalidError.js';

export class ValidateQueuePassUseCase {
  public constructor(private readonly waitingRoomStore: IWaitingRoomStore) {}

  public async execute(input: IValidateQueuePassInput): Promise<void> {
    if (!input.queuePassToken || input.queuePassToken.trim().length === 0) {
      throw new QueuePassInvalidError(input.eventId);
    }

    const isValid = await this.waitingRoomStore.validateQueuePass(
      input.eventId,
      input.userId,
      input.queuePassToken.trim(),
    );

    if (!isValid) {
      throw new QueuePassInvalidError(input.eventId);
    }
  }
}
