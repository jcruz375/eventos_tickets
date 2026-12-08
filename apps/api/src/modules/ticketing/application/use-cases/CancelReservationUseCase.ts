import { ForbiddenError } from '@/modules/identity/domain/errors/ForbiddenError.js';
import type {
  ICancelReservationInput,
  IOrderOutput,
} from '@/modules/ticketing/application/dtos/types.js';
import { toOrderOutput } from '@/modules/ticketing/application/dtos/types.js';
import type { ISeatLockService } from '@/modules/ticketing/application/ports/ISeatLockService.js';
import type { ITicketingCatalogPort } from '@/modules/ticketing/application/ports/ITicketingCatalogPort.js';
import { releaseReservationInventory } from '@/modules/ticketing/application/use-cases/releaseReservationInventory.js';
import { OrderCannotBeCancelledError } from '@/modules/ticketing/domain/errors/OrderCannotBeCancelledError.js';
import { OrderNotFoundError } from '@/modules/ticketing/domain/errors/OrderNotFoundError.js';
import type { IEventCpfQuotaRepository } from '@/modules/ticketing/domain/repositories/IEventCpfQuotaRepository.js';
import type { IOrderRepository } from '@/modules/ticketing/domain/repositories/IOrderRepository.js';
import type { IClock } from '@/shared/application/IClock.js';
import type { IOutboxRepository } from '@/shared/application/IOutboxRepository.js';
import type { IUnitOfWork } from '@/shared/application/IUnitOfWork.js';
import { SystemClock } from '@/shared/infrastructure/clock/SystemClock.js';

export class CancelReservationUseCase {
  public constructor(
    private readonly orderRepository: IOrderRepository,
    private readonly cpfQuotaRepository: IEventCpfQuotaRepository,
    private readonly catalogPort: ITicketingCatalogPort,
    private readonly seatLockService: ISeatLockService,
    private readonly outboxRepository: IOutboxRepository,
    private readonly unitOfWork: IUnitOfWork,
    private readonly clock: IClock = new SystemClock(),
  ) {}

  public async execute(input: ICancelReservationInput): Promise<IOrderOutput> {
    const now = this.clock.now();
    let seatIdsToUnlock: string[] = [];

    const cancelledOrder = await this.unitOfWork.run(async (tx) => {
      const order = await this.orderRepository.findByIdForUpdate(input.orderId, tx);
      if (!order) {
        throw new OrderNotFoundError(input.orderId);
      }
      if (order.buyerId !== input.buyerId) {
        throw new ForbiddenError();
      }
      if (order.status !== 'RESERVED') {
        throw new OrderCannotBeCancelledError(order.id, order.status);
      }

      seatIdsToUnlock = await releaseReservationInventory({
        order,
        now,
        tx,
        catalogPort: this.catalogPort,
        cpfQuotaRepository: this.cpfQuotaRepository,
        orderRepository: this.orderRepository,
        outboxRepository: this.outboxRepository,
        transitionOrder: (targetOrder, transitionTime) => {
          targetOrder.cancel(transitionTime);
        },
      });

      return order;
    });

    if (seatIdsToUnlock.length > 0) {
      await this.seatLockService.releaseSeats(seatIdsToUnlock, cancelledOrder.id);
    }

    return toOrderOutput(cancelledOrder, now);
  }
}
