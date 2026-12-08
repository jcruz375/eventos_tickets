import { ForbiddenError } from '@/modules/identity/domain/errors/ForbiddenError.js';
import type { IOrderOutput } from '@/modules/ticketing/application/dtos/types.js';
import { toOrderOutput } from '@/modules/ticketing/application/dtos/types.js';
import type { IOrderRepository } from '@/modules/ticketing/domain/repositories/IOrderRepository.js';
import type { IClock } from '@/shared/application/IClock.js';
import { SystemClock } from '@/shared/infrastructure/clock/SystemClock.js';

export class GetOrderByIdUseCase {
  public constructor(
    private readonly orderRepository: IOrderRepository,
    private readonly clock: IClock = new SystemClock(),
  ) {}

  public async execute(input: { orderId: string; buyerId: string }): Promise<IOrderOutput | null> {
    const order = await this.orderRepository.findById(input.orderId);
    if (!order) {
      return null;
    }
    if (order.buyerId !== input.buyerId) {
      throw new ForbiddenError();
    }
    return toOrderOutput(order, this.clock.now());
  }
}
