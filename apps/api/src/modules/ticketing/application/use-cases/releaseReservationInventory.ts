import type { ITicketingCatalogPort } from '@/modules/ticketing/application/ports/ITicketingCatalogPort.js';
import type { Order } from '@/modules/ticketing/domain/entities/Order.js';
import type { IEventCpfQuotaRepository } from '@/modules/ticketing/domain/repositories/IEventCpfQuotaRepository.js';
import type { IOrderRepository } from '@/modules/ticketing/domain/repositories/IOrderRepository.js';
import { releaseToSectorBatches } from '@/modules/ticketing/domain/services/BatchAllocator.js';
import type { IOutboxRepository } from '@/shared/application/IOutboxRepository.js';
import type { ITransactionContext } from '@/shared/application/IUnitOfWork.js';

function uniqueSorted(values: readonly string[]): string[] {
  return [...new Set(values)].sort((a, b) => a.localeCompare(b));
}

export async function releaseReservationInventory(params: {
  order: Order;
  now: Date;
  tx: ITransactionContext;
  catalogPort: ITicketingCatalogPort;
  cpfQuotaRepository: IEventCpfQuotaRepository;
  orderRepository: IOrderRepository;
  outboxRepository: IOutboxRepository;
  transitionOrder: (order: Order, now: Date) => void;
}): Promise<string[]> {
  const { order, now, tx } = params;
  const sectorIds = uniqueSorted(order.items.map((item) => item.sectorId));
  const seatIds = uniqueSorted(
    order.items.map((item) => item.seatId).filter((id): id is string => id !== null),
  );

  // Ordem determinística de locks: ticket_batches -> sectors -> event_cpf_quotas -> seats
  const lockedBatches = await params.catalogPort.lockBatchesBySectorIdsForUpdate(sectorIds, tx);
  const lockedSectors = await params.catalogPort.lockSectorsByIdsForUpdate(sectorIds, tx);
  const cpfQuota = await params.cpfQuotaRepository.ensureAndLock(
    order.eventId,
    order.buyerCpfHash,
    tx,
  );
  if (seatIds.length > 0) {
    await params.catalogPort.lockSeatsByIdsForUpdate(seatIds, tx);
  }

  const releaseByBatchPerSector = new Map<string, Map<string, number>>();
  const halfCountBySector = new Map<string, number>();

  for (const item of order.items) {
    const batchMap = releaseByBatchPerSector.get(item.sectorId) ?? new Map<string, number>();
    batchMap.set(item.batchId, (batchMap.get(item.batchId) ?? 0) + 1);
    releaseByBatchPerSector.set(item.sectorId, batchMap);

    if (item.pricingTier === 'HALF') {
      halfCountBySector.set(item.sectorId, (halfCountBySector.get(item.sectorId) ?? 0) + 1);
    }
  }

  const batchUpdates = sectorIds.flatMap((sectorId) =>
    releaseToSectorBatches(
      sectorId,
      lockedBatches,
      releaseByBatchPerSector.get(sectorId) ?? new Map<string, number>(),
      now,
    ),
  );

  const sectorUpdates = lockedSectors
    .filter((sector) => (halfCountBySector.get(sector.id) ?? 0) > 0)
    .map((sector) => ({
      id: sector.id,
      halfPriceReservedCount: Math.max(
        0,
        sector.halfPriceReservedCount - (halfCountBySector.get(sector.id) ?? 0),
      ),
      halfPriceSoldCount: sector.halfPriceSoldCount,
    }));

  cpfQuota.releaseReservation(order.items.length);
  params.transitionOrder(order, now);

  await params.catalogPort.applyInventoryUpdates(
    {
      batches: batchUpdates,
      sectors: sectorUpdates,
      seatStatusUpdates: seatIds.length > 0 ? [{ seatIds, status: 'AVAILABLE' }] : [],
    },
    tx,
  );
  await params.cpfQuotaRepository.save(cpfQuota, tx);
  await params.orderRepository.update(order, tx);
  await params.outboxRepository.save(order.pullDomainEvents(), tx);

  return seatIds;
}
