import { toOrderOutput, type IOrderOutput } from '@/modules/ticketing/application/dtos/types.js';
import type { ITicketingCatalogPort } from '@/modules/ticketing/application/ports/ITicketingCatalogPort.js';
import type { ITicketingIdentityPort } from '@/modules/ticketing/application/ports/ITicketingIdentityPort.js';
import type { IOrderRepository } from '@/modules/ticketing/domain/repositories/IOrderRepository.js';
import type { IClock } from '@/shared/application/IClock.js';
import { DomainError } from '@/shared/domain/DomainError.js';

export interface IOrganizerOrderOutput extends IOrderOutput {
  buyerName: string;
  buyerCpfMasked: string;
}

class EventForbiddenError extends DomainError {
  public constructor() {
    super('Você não tem permissão para visualizar pedidos deste evento.', 'FORBIDDEN', 403);
  }
}

export class ListEventOrdersUseCase {
  public constructor(
    private readonly orderRepository: IOrderRepository,
    private readonly catalogPort: ITicketingCatalogPort,
    private readonly identityPort: ITicketingIdentityPort,
    private readonly clock: IClock,
  ) {}

  public async execute(eventId: string, organizerId: string): Promise<IOrganizerOrderOutput[]> {
    const policy = await this.catalogPort.findEventReservationPolicy(eventId);
    if (!policy || policy.organizerId !== organizerId) {
      throw new EventForbiddenError();
    }

    const orders = await this.orderRepository.findByEventId(eventId);
    const now = this.clock.now();

    const uniqueBuyerIds = [...new Set(orders.map((o) => o.buyerId))];
    const buyerEntries = await Promise.all(
      uniqueBuyerIds.map(async (buyerId) => {
        const identity = await this.identityPort.findUserIdentityById(buyerId);
        return [buyerId, identity] as const;
      }),
    );
    const buyerMap = new Map(buyerEntries);

    return orders.map((order) => {
      const buyer = buyerMap.get(order.buyerId);
      return {
        ...toOrderOutput(order, now),
        buyerName: buyer?.name ?? 'Comprador',
        buyerCpfMasked: buyer?.cpfMasked ?? '***.***.***-**',
      };
    });
  }
}
