import { randomUUID } from 'node:crypto';
import { UnauthenticatedError } from '@/modules/identity/domain/errors/UnauthenticatedError.js';
import type {
  IOrderOutput,
  IReserveSeatsInput,
} from '@/modules/ticketing/application/dtos/types.js';
import { toOrderOutput } from '@/modules/ticketing/application/dtos/types.js';
import type { ISeatLockService } from '@/modules/ticketing/application/ports/ISeatLockService.js';
import type {
  ILockedBatchState,
  ILockedSeatState,
  ILockedSectorState,
  ITicketingCatalogPort,
} from '@/modules/ticketing/application/ports/ITicketingCatalogPort.js';
import type { ITicketingIdentityPort } from '@/modules/ticketing/application/ports/ITicketingIdentityPort.js';
import type { ITicketingWaitingRoomPort } from '@/modules/ticketing/application/ports/ITicketingWaitingRoomPort.js';
import { MAX_ITEMS_PER_RESERVATION } from '@/modules/ticketing/domain/constants.js';
import { Order } from '@/modules/ticketing/domain/entities/Order.js';
import { computeUnitPriceCents, OrderItem } from '@/modules/ticketing/domain/entities/OrderItem.js';
import { EventSalesNotOpenError } from '@/modules/ticketing/domain/errors/EventSalesNotOpenError.js';
import { HalfPriceQuotaExceededError } from '@/modules/ticketing/domain/errors/HalfPriceQuotaExceededError.js';
import { InvalidReservationRequestError } from '@/modules/ticketing/domain/errors/InvalidReservationRequestError.js';
import { SeatUnavailableError } from '@/modules/ticketing/domain/errors/SeatUnavailableError.js';
import type { IEventCpfQuotaRepository } from '@/modules/ticketing/domain/repositories/IEventCpfQuotaRepository.js';
import type { IOrderRepository } from '@/modules/ticketing/domain/repositories/IOrderRepository.js';
import { allocateFromSectorBatches } from '@/modules/ticketing/domain/services/BatchAllocator.js';
import type { IClock } from '@/shared/application/IClock.js';
import type { IOutboxRepository } from '@/shared/application/IOutboxRepository.js';
import type { IUnitOfWork } from '@/shared/application/IUnitOfWork.js';
import { SystemClock } from '@/shared/infrastructure/clock/SystemClock.js';

function isPostgresUniqueSeatViolation(error: unknown): boolean {
  if (typeof error !== 'object' || error === null) {
    return false;
  }
  const pgError = error as { code?: unknown; constraint?: unknown };
  return pgError.code === '23505' && pgError.constraint === 'uq_active_seat_order_item';
}

function uniqueSorted(values: readonly string[]): string[] {
  return [...new Set(values)].sort((a, b) => a.localeCompare(b));
}

export class ReserveSeatsUseCase {
  public constructor(
    private readonly orderRepository: IOrderRepository,
    private readonly cpfQuotaRepository: IEventCpfQuotaRepository,
    private readonly catalogPort: ITicketingCatalogPort,
    private readonly identityPort: ITicketingIdentityPort,
    private readonly seatLockService: ISeatLockService,
    private readonly outboxRepository: IOutboxRepository,
    private readonly unitOfWork: IUnitOfWork,
    private readonly clock: IClock = new SystemClock(),
    private readonly waitingRoomPort?: ITicketingWaitingRoomPort,
  ) {}

  public async execute(input: IReserveSeatsInput): Promise<IOrderOutput> {
    if (input.items.length === 0 || input.items.length > MAX_ITEMS_PER_RESERVATION) {
      throw new InvalidReservationRequestError(
        `Selecione entre 1 e ${MAX_ITEMS_PER_RESERVATION} ingressos por reserva.`,
      );
    }

    const rawSeatIds: string[] = [];
    for (const item of input.items) {
      if (item.seatId) {
        if (rawSeatIds.includes(item.seatId)) {
          throw new InvalidReservationRequestError('Não é permitido duplicar o mesmo assento.');
        }
        rawSeatIds.push(item.seatId);
      }
    }

    const buyer = await this.identityPort.findUserIdentityById(input.buyerId);
    if (!buyer) {
      throw new UnauthenticatedError();
    }

    if (this.waitingRoomPort) {
      const isQueueActive = await this.waitingRoomPort.isQueueModeActive(input.eventId);
      if (isQueueActive) {
        await this.waitingRoomPort.validateQueuePass({
          eventId: input.eventId,
          userId: input.buyerId,
          queuePassToken: input.queuePassToken ?? null,
        });
      }
    }

    const event = await this.catalogPort.findEventReservationPolicy(input.eventId);
    if (!event) {
      throw new EventSalesNotOpenError('Evento não encontrado ou indisponível.');
    }

    const now = this.clock.now();
    const isStatusOpen = event.status === 'PUBLISHED' || event.status === 'SALES_OPEN';
    if (!isStatusOpen || now.getTime() < event.salesOpenAt.getTime()) {
      throw new EventSalesNotOpenError();
    }

    const orderId = randomUUID();
    const sortedSeatIds = uniqueSorted(rawSeatIds);
    const sortedSectorIds = uniqueSorted(input.items.map((item) => item.sectorId));

    // 1. Escudo rápido Redis (SET NX EX) antes de abrir transação no PostgreSQL.
    if (sortedSeatIds.length > 0) {
      const lockResult = await this.seatLockService.acquireSeats(
        sortedSeatIds,
        orderId,
        event.reservationTtlSeconds,
      );
      if (!lockResult.acquired) {
        throw new SeatUnavailableError(lockResult.failedSeatId);
      }
    }

    try {
      const createdOrder = await this.unitOfWork.run(async (tx) => {
        // 2. Ordem determinística de locks: ticket_batches -> sectors -> event_cpf_quotas -> seats
        const lockedBatches = await this.catalogPort.lockBatchesBySectorIdsForUpdate(
          sortedSectorIds,
          tx,
        );
        const lockedSectors = await this.catalogPort.lockSectorsByIdsForUpdate(sortedSectorIds, tx);
        const cpfQuota = await this.cpfQuotaRepository.ensureAndLock(
          input.eventId,
          buyer.cpfHash,
          tx,
        );
        const lockedSeats =
          sortedSeatIds.length > 0
            ? await this.catalogPort.lockSeatsByIdsForUpdate(sortedSeatIds, tx)
            : [];

        cpfQuota.reserve(input.items.length, event.maxTicketsPerCpf);

        const sectorsById = new Map<string, ILockedSectorState>(
          lockedSectors.map((sector) => [sector.id, sector]),
        );
        const seatsById = new Map<string, ILockedSeatState>(
          lockedSeats.map((seat) => [seat.id, seat]),
        );

        const itemsBySector = new Map<string, (typeof input.items)[number][]>();
        for (const item of input.items) {
          const sector = sectorsById.get(item.sectorId);
          if (!sector || sector.eventId !== input.eventId) {
            throw new InvalidReservationRequestError('Setor inválido para este evento.');
          }
          if (sector.kind === 'SEATED') {
            if (!item.seatId) {
              throw new InvalidReservationRequestError(
                `O setor ${sector.name} exige a seleção de um assento.`,
              );
            }
            const seat = seatsById.get(item.seatId);
            if (
              !seat ||
              seat.sectorId !== sector.id ||
              seat.isBlocked ||
              seat.status !== 'AVAILABLE'
            ) {
              throw new SeatUnavailableError(item.seatId);
            }
          } else if (item.seatId) {
            throw new InvalidReservationRequestError(
              `O setor ${sector.name} é de admissão geral e não possui assentos numerados.`,
            );
          }

          const list = itemsBySector.get(sector.id) ?? [];
          list.push(item);
          itemsBySector.set(sector.id, list);
        }

        const batchUpdates: Array<{
          id: string;
          reservedCount: number;
          soldCount: number;
          status: ILockedBatchState['status'];
        }> = [];
        const sectorUpdates: Array<{
          id: string;
          halfPriceReservedCount: number;
          halfPriceSoldCount: number;
        }> = [];
        const orderItems: OrderItem[] = [];

        for (const [sectorId, sectorItems] of itemsBySector.entries()) {
          const sector = sectorsById.get(sectorId);
          if (!sector) {
            continue;
          }

          const requestedHalfCount = sectorItems.filter(
            (item) => item.pricingTier === 'HALF',
          ).length;
          const remainingHalfQuota = Math.max(
            0,
            sector.halfPriceQuota - sector.halfPriceReservedCount - sector.halfPriceSoldCount,
          );
          if (requestedHalfCount > remainingHalfQuota) {
            throw new HalfPriceQuotaExceededError(sector.id, remainingHalfQuota);
          }
          if (requestedHalfCount > 0) {
            sectorUpdates.push({
              id: sector.id,
              halfPriceReservedCount: sector.halfPriceReservedCount + requestedHalfCount,
              halfPriceSoldCount: sector.halfPriceSoldCount,
            });
          }

          const allocation = allocateFromSectorBatches(
            sector.id,
            lockedBatches,
            sectorItems.length,
            now,
          );
          batchUpdates.push(...allocation.updates);

          sectorItems.forEach((item, index) => {
            const allocatedUnit = allocation.units[index];
            if (!allocatedUnit) {
              throw new InvalidReservationRequestError('Falha ao alocar lote para o item.');
            }
            orderItems.push(
              OrderItem.create({
                orderId,
                sectorId: sector.id,
                batchId: allocatedUnit.batchId,
                seatId: item.seatId ?? null,
                pricingTier: item.pricingTier,
                unitPriceCents: computeUnitPriceCents(allocatedUnit.priceCents, item.pricingTier),
              }),
            );
          });
        }

        const expiresAt = new Date(now.getTime() + event.reservationTtlSeconds * 1000);
        const order = Order.create({
          id: orderId,
          eventId: input.eventId,
          buyerId: input.buyerId,
          buyerCpfHash: buyer.cpfHash,
          idempotencyKey: input.idempotencyKey ?? null,
          expiresAt,
          createdAt: now,
          items: orderItems,
          reservationTtlSeconds: event.reservationTtlSeconds,
        });

        await this.catalogPort.applyInventoryUpdates(
          {
            batches: batchUpdates,
            sectors: sectorUpdates,
            seatStatusUpdates:
              sortedSeatIds.length > 0 ? [{ seatIds: sortedSeatIds, status: 'RESERVED' }] : [],
          },
          tx,
        );
        await this.cpfQuotaRepository.save(cpfQuota, tx);
        await this.orderRepository.save(order, tx);
        await this.outboxRepository.save(order.pullDomainEvents(), tx);

        return order;
      });

      return toOrderOutput(createdOrder, now);
    } catch (error: unknown) {
      if (sortedSeatIds.length > 0) {
        await this.seatLockService.releaseSeats(sortedSeatIds, orderId);
      }
      if (isPostgresUniqueSeatViolation(error)) {
        throw new SeatUnavailableError(sortedSeatIds[0] ?? 'unknown');
      }
      throw error;
    }
  }
}
