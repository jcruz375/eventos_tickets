import { toOrderOutput, type IOrderOutput } from '@/modules/ticketing/application/dtos/types.js';
import type { IOrderRepository } from '@/modules/ticketing/domain/repositories/IOrderRepository.js';
import type { IClock } from '@/shared/application/IClock.js';

export class ListMyOrdersUseCase {
  public constructor(
    private readonly orderRepository: IOrderRepository,
    private readonly clock: IClock,
  ) {}

  public async execute(buyerId: string): Promise<IOrderOutput[]> {
    const orders = await this.orderRepository.findByBuyerId(buyerId);
    const now = this.clock.now();
    return orders.map((order) => toOrderOutput(order, now));
  }
}
