import type {
  IReleaseExpiredReservationInput,
  IReleaseExpiredReservationOutput,
} from '@/modules/ticketing/application/dtos/types.js';
import type { ISeatLockService } from '@/modules/ticketing/application/ports/ISeatLockService.js';
import type { ITicketingCatalogPort } from '@/modules/ticketing/application/ports/ITicketingCatalogPort.js';
import { releaseReservationInventory } from '@/modules/ticketing/application/use-cases/releaseReservationInventory.js';
import type { IEventCpfQuotaRepository } from '@/modules/ticketing/domain/repositories/IEventCpfQuotaRepository.js';
import type { IOrderRepository } from '@/modules/ticketing/domain/repositories/IOrderRepository.js';
import type { IClock } from '@/shared/application/IClock.js';
import type { IOutboxRepository } from '@/shared/application/IOutboxRepository.js';
import type { IUnitOfWork } from '@/shared/application/IUnitOfWork.js';
import { SystemClock } from '@/shared/infrastructure/clock/SystemClock.js';

export class ReleaseExpiredReservationUseCase {
  public constructor(
    private readonly orderRepository: IOrderRepository,
    private readonly cpfQuotaRepository: IEventCpfQuotaRepository,
    private readonly catalogPort: ITicketingCatalogPort,
    private readonly seatLockService: ISeatLockService,
    private readonly outboxRepository: IOutboxRepository,
    private readonly unitOfWork: IUnitOfWork,
    private readonly clock: IClock = new SystemClock(),
  ) {}

  public async execute(
    input: IReleaseExpiredReservationInput,
  ): Promise<IReleaseExpiredReservationOutput> {
    const now = this.clock.now();
    let seatIdsToUnlock: string[] = [];
    let ownerOrderId: string | null = null;

    const result = await this.unitOfWork.run(async (tx) => {
      const order = await this.orderRepository.findByIdForUpdate(input.orderId, tx);
      if (!order) {
        return { released: false, status: 'NOT_FOUND' };
      }
      if (order.status !== 'RESERVED') {
        return { released: false, status: order.status };
      }
      if (!input.force && order.expiresAt.getTime() > now.getTime()) {
        return { released: false, status: order.status };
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
          targetOrder.expire(transitionTime);
        },
      });
      ownerOrderId = order.id;

      return { released: true, status: order.status };
    });

    if (result.released && ownerOrderId && seatIdsToUnlock.length > 0) {
      await this.seatLockService.releaseSeats(seatIdsToUnlock, ownerOrderId);
    }

    return result;
  }
}
