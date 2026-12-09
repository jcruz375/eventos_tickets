import { toOrderOutput, type IOrderOutput } from '@/modules/ticketing/application/dtos/types.js';
import type { ITicketingCatalogPort } from '@/modules/ticketing/application/ports/ITicketingCatalogPort.js';
import type { ITicketingIdentityPort } from '@/modules/ticketing/application/ports/ITicketingIdentityPort.js';
import { OrderCannotBeCancelledError } from '@/modules/ticketing/domain/errors/OrderCannotBeCancelledError.js';
import { OrderNotFoundError } from '@/modules/ticketing/domain/errors/OrderNotFoundError.js';
import type { IEventCpfQuotaRepository } from '@/modules/ticketing/domain/repositories/IEventCpfQuotaRepository.js';
import type { IOrderRepository } from '@/modules/ticketing/domain/repositories/IOrderRepository.js';
import type { ITicketRepository } from '@/modules/ticketing/domain/repositories/ITicketRepository.js';
import { refundSectorBatchesSale } from '@/modules/ticketing/domain/services/BatchAllocator.js';
import type { IOutboxRepository } from '@/shared/application/IOutboxRepository.js';
import type { ITransactionContext } from '@/shared/application/IUnitOfWork.js';

export interface IRefundPaidOrderInventoryInput {
  orderId: string;
  organizerId: string;
  reason?: string | null;
  now: Date;
}

export interface IRefundPaidOrderInventoryResult {
  order: IOrderOutput;
  seatIds: string[];
  buyerId: string;
}

function uniqueSorted(values: readonly string[]): string[] {
  return [...new Set(values)].sort((a, b) => a.localeCompare(b));
}

export class RefundPaidOrderInventoryUseCase {
  public constructor(
    private readonly orderRepository: IOrderRepository,
    private readonly ticketRepository: ITicketRepository,
    private readonly cpfQuotaRepository: IEventCpfQuotaRepository,
    private readonly catalogPort: ITicketingCatalogPort,
    private readonly identityPort: ITicketingIdentityPort,
    private readonly outboxRepository: IOutboxRepository,
  ) {}

  public async executeInTransaction(
    input: IRefundPaidOrderInventoryInput,
    tx: ITransactionContext,
  ): Promise<IRefundPaidOrderInventoryResult> {
    const order = await this.orderRepository.findByIdForUpdate(input.orderId, tx);
    if (!order) {
      throw new OrderNotFoundError(input.orderId);
    }
    if (order.status !== 'PAID') {
      throw new OrderCannotBeCancelledError(order.id, order.status);
    }

    const sectorIds = uniqueSorted(order.items.map((item) => item.sectorId));
    const seatIds = uniqueSorted(
      order.items.map((item) => item.seatId).filter((id): id is string => id !== null),
    );

    // Ordem determinística de locks: ticket_batches -> sectors -> event_cpf_quotas -> seats
    const lockedBatches = await this.catalogPort.lockBatchesBySectorIdsForUpdate(sectorIds, tx);
    const lockedSectors = await this.catalogPort.lockSectorsByIdsForUpdate(sectorIds, tx);
    const cpfQuota = await this.cpfQuotaRepository.ensureAndLock(
      order.eventId,
      order.buyerCpfHash,
      tx,
    );
    if (seatIds.length > 0) {
      await this.catalogPort.lockSeatsByIdsForUpdate(seatIds, tx);
    }

    const qtyByBatchPerSector = new Map<string, Map<string, number>>();
    const halfCountBySector = new Map<string, number>();

    for (const item of order.items) {
      const batchMap = qtyByBatchPerSector.get(item.sectorId) ?? new Map<string, number>();
      batchMap.set(item.batchId, (batchMap.get(item.batchId) ?? 0) + 1);
      qtyByBatchPerSector.set(item.sectorId, batchMap);

      if (item.pricingTier === 'HALF') {
        halfCountBySector.set(item.sectorId, (halfCountBySector.get(item.sectorId) ?? 0) + 1);
      }
    }

    const batchUpdates = sectorIds.flatMap((sectorId) =>
      refundSectorBatchesSale(
        sectorId,
        lockedBatches,
        qtyByBatchPerSector.get(sectorId) ?? new Map<string, number>(),
        input.now,
      ),
    );

    const sectorUpdates = lockedSectors
      .filter((sector) => (halfCountBySector.get(sector.id) ?? 0) > 0)
      .map((sector) => {
        const halfQty = halfCountBySector.get(sector.id) ?? 0;
        return {
          id: sector.id,
          halfPriceReservedCount: sector.halfPriceReservedCount,
          halfPriceSoldCount: Math.max(0, sector.halfPriceSoldCount - halfQty),
        };
      });

    const tickets = await this.ticketRepository.findByOrderItemIds(
      order.items.map((item) => item.id),
      tx,
    );
    for (const ticket of tickets) {
      ticket.cancel();
    }

    cpfQuota.refundOwned(order.items.length);
    order.refund(input.now, input.reason);

    const buyer = await this.identityPort.findUserIdentityById(order.buyerId);
    const eventPolicy = await this.catalogPort.findEventReservationPolicy(order.eventId, tx);

    await this.catalogPort.applyInventoryUpdates(
      {
        batches: batchUpdates,
        sectors: sectorUpdates,
        seatStatusUpdates: seatIds.length > 0 ? [{ seatIds, status: 'AVAILABLE' }] : [],
      },
      tx,
    );
    await this.cpfQuotaRepository.save(cpfQuota, tx);
    await this.ticketRepository.updateMany(tickets, tx);
    await this.orderRepository.update(order, tx);

    await this.outboxRepository.save(
      [
        {
          eventType: 'order.refunded',
          aggregateType: 'Order',
          aggregateId: order.id,
          occurredAt: input.now,
          payload: {
            orderId: order.id,
            eventId: order.eventId,
            eventTitle: eventPolicy?.title ?? 'Evento',
            buyerId: order.buyerId,
            buyerName: buyer?.name ?? 'Comprador',
            buyerEmail: buyer?.email ?? '',
            totalCents: order.totalCents,
            reason: input.reason ?? null,
          },
        },
      ],
      tx,
    );

    return {
      order: toOrderOutput(order, input.now),
      seatIds,
      buyerId: order.buyerId,
    };
  }
}
