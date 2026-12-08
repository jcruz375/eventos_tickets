import type { IOrderOutput } from '@/modules/ticketing/application/dtos/types.js';
import { toOrderOutput } from '@/modules/ticketing/application/dtos/types.js';
import type { IOrderRepository } from '@/modules/ticketing/domain/repositories/IOrderRepository.js';
import type { IClock } from '@/shared/application/IClock.js';
import { SystemClock } from '@/shared/infrastructure/clock/SystemClock.js';

export class GetMyActiveReservationUseCase {
  public constructor(
    private readonly orderRepository: IOrderRepository,
    private readonly clock: IClock = new SystemClock(),
  ) {}

  public async execute(input: { eventId: string; buyerId: string }): Promise<IOrderOutput | null> {
    const order = await this.orderRepository.findActiveByEventAndBuyer(
      input.eventId,
      input.buyerId,
    );
    const now = this.clock.now();
    if (!order || order.expiresAt.getTime() <= now.getTime()) {
      return null;
    }
    return toOrderOutput(order, now);
  }
}
