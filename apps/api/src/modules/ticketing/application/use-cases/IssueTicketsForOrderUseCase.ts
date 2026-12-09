import type { ITicketingCatalogPort } from '@/modules/ticketing/application/ports/ITicketingCatalogPort.js';
import type { ITicketingIdentityPort } from '@/modules/ticketing/application/ports/ITicketingIdentityPort.js';
import type { ITotpSecretProtector } from '@/modules/ticketing/application/ports/ITotpSecretProtector.js';
import { Ticket } from '@/modules/ticketing/domain/entities/Ticket.js';
import { OrderCannotBeCancelledError } from '@/modules/ticketing/domain/errors/OrderCannotBeCancelledError.js';
import { OrderNotFoundError } from '@/modules/ticketing/domain/errors/OrderNotFoundError.js';
import type { IEventCpfQuotaRepository } from '@/modules/ticketing/domain/repositories/IEventCpfQuotaRepository.js';
import type { IOrderRepository } from '@/modules/ticketing/domain/repositories/IOrderRepository.js';
import type { ITicketRepository } from '@/modules/ticketing/domain/repositories/ITicketRepository.js';
import { confirmSectorBatchesSale } from '@/modules/ticketing/domain/services/BatchAllocator.js';
import type { IOutboxRepository } from '@/shared/application/IOutboxRepository.js';
import type { ITransactionContext } from '@/shared/application/IUnitOfWork.js';

export interface IIssueTicketsForOrderInput {
  orderId: string;
  paymentId: string;
  now: Date;
}

export interface IIssueTicketsForOrderResult {
  issuedTicketCount: number;
  seatIds: string[];
  buyerId: string;
}

function uniqueSorted(values: readonly string[]): string[] {
  return [...new Set(values)].sort((a, b) => a.localeCompare(b));
}

export class IssueTicketsForOrderUseCase {
  public constructor(
    private readonly orderRepository: IOrderRepository,
    private readonly ticketRepository: ITicketRepository,
    private readonly cpfQuotaRepository: IEventCpfQuotaRepository,
    private readonly catalogPort: ITicketingCatalogPort,
    private readonly identityPort: ITicketingIdentityPort,
    private readonly totpSecretProtector: ITotpSecretProtector,
    private readonly outboxRepository: IOutboxRepository,
  ) {}

  public async executeInTransaction(
    input: IIssueTicketsForOrderInput,
    tx: ITransactionContext,
  ): Promise<IIssueTicketsForOrderResult> {
    const order = await this.orderRepository.findByIdForUpdate(input.orderId, tx);
    if (!order) {
      throw new OrderNotFoundError(input.orderId);
    }

    const seatIds = uniqueSorted(
      order.items.map((item) => item.seatId).filter((id): id is string => id !== null),
    );

    if (order.status === 'PAID') {
      const existingTickets = await this.ticketRepository.findByOrderItemIds(
        order.items.map((item) => item.id),
        tx,
      );
      return {
        issuedTicketCount: existingTickets.length,
        seatIds,
        buyerId: order.buyerId,
      };
    }

    if (order.status !== 'RESERVED') {
      throw new OrderCannotBeCancelledError(order.id, order.status);
    }

    const sectorIds = uniqueSorted(order.items.map((item) => item.sectorId));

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
      confirmSectorBatchesSale(
        sectorId,
        lockedBatches,
        qtyByBatchPerSector.get(sectorId) ?? new Map<string, number>(),
      ),
    );

    const sectorUpdates = lockedSectors
      .filter((sector) => (halfCountBySector.get(sector.id) ?? 0) > 0)
      .map((sector) => {
        const halfQty = halfCountBySector.get(sector.id) ?? 0;
        return {
          id: sector.id,
          halfPriceReservedCount: Math.max(0, sector.halfPriceReservedCount - halfQty),
          halfPriceSoldCount: sector.halfPriceSoldCount + halfQty,
        };
      });

    cpfQuota.confirmSale(order.items.length);
    order.markPaid(input.now);

    const buyer = await this.identityPort.findUserIdentityById(order.buyerId);
    const eventPolicy = await this.catalogPort.findEventReservationPolicy(order.eventId, tx);

    const issuedTickets = order.items.map((item) =>
      Ticket.issue({
        orderItemId: item.id,
        eventId: order.eventId,
        sectorId: item.sectorId,
        seatId: item.seatId,
        ownerId: order.buyerId,
        ownerCpfHash: order.buyerCpfHash,
        ownerName: buyer?.name ?? 'Titular',
        pricingTier: item.pricingTier,
        totpSecretEncrypted: this.totpSecretProtector.generateAndEncrypt(),
        createdAt: input.now,
      }),
    );

    await this.catalogPort.applyInventoryUpdates(
      {
        batches: batchUpdates,
        sectors: sectorUpdates,
        seatStatusUpdates: seatIds.length > 0 ? [{ seatIds, status: 'SOLD' }] : [],
      },
      tx,
    );
    await this.cpfQuotaRepository.save(cpfQuota, tx);
    await this.orderRepository.update(order, tx);
    await this.ticketRepository.saveMany(issuedTickets, tx);

    await this.outboxRepository.save(
      [
        {
          eventType: 'ticket.issued',
          aggregateType: 'Order',
          aggregateId: order.id,
          occurredAt: input.now,
          payload: {
            orderId: order.id,
            paymentId: input.paymentId,
            eventId: order.eventId,
            eventTitle: eventPolicy?.title ?? 'Evento',
            eventVenueName: eventPolicy?.venueName ?? '',
            buyerId: order.buyerId,
            buyerName: buyer?.name ?? 'Comprador',
            buyerEmail: buyer?.email ?? '',
            totalCents: order.totalCents,
            ticketCount: issuedTickets.length,
            ticketIds: issuedTickets.map((t) => t.id),
          },
        },
      ],
      tx,
    );

    return {
      issuedTicketCount: issuedTickets.length,
      seatIds,
      buyerId: order.buyerId,
    };
  }
}
