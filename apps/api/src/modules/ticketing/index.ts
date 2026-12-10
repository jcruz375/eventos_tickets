import type { IResolvers } from '@graphql-tools/utils';
import type { IPaymentsTicketingPort } from '@/modules/payments/application/ports/IPaymentsTicketingPort.js';
import type { ISeatLockService } from '@/modules/ticketing/application/ports/ISeatLockService.js';
import type { ITicketingCatalogPort } from '@/modules/ticketing/application/ports/ITicketingCatalogPort.js';
import type { ITicketingIdentityPort } from '@/modules/ticketing/application/ports/ITicketingIdentityPort.js';
import type { ITicketingWaitingRoomPort } from '@/modules/ticketing/application/ports/ITicketingWaitingRoomPort.js';
import type { ITotpSecretProtector } from '@/modules/ticketing/application/ports/ITotpSecretProtector.js';
import { CancelReservationUseCase } from '@/modules/ticketing/application/use-cases/CancelReservationUseCase.js';
import { GetMyActiveReservationUseCase } from '@/modules/ticketing/application/use-cases/GetMyActiveReservationUseCase.js';
import { GetOrderByIdUseCase } from '@/modules/ticketing/application/use-cases/GetOrderByIdUseCase.js';
import { IssueTicketsForOrderUseCase } from '@/modules/ticketing/application/use-cases/IssueTicketsForOrderUseCase.js';
import { ListEventOrdersUseCase } from '@/modules/ticketing/application/use-cases/ListEventOrdersUseCase.js';
import { ListMyOrdersUseCase } from '@/modules/ticketing/application/use-cases/ListMyOrdersUseCase.js';
import { ListMyTicketsUseCase } from '@/modules/ticketing/application/use-cases/ListMyTicketsUseCase.js';
import { TransferTicketUseCase } from '@/modules/ticketing/application/use-cases/TransferTicketUseCase.js';
import type { ITicketTransferRepository } from '@/modules/ticketing/domain/repositories/ITicketTransferRepository.js';
import { DrizzleTicketTransferRepository } from './infrastructure/persistence/DrizzleTicketTransferRepository.js';
import { RefundPaidOrderInventoryUseCase } from '@/modules/ticketing/application/use-cases/RefundPaidOrderInventoryUseCase.js';
import { ReleaseExpiredReservationUseCase } from '@/modules/ticketing/application/use-cases/ReleaseExpiredReservationUseCase.js';
import { ReserveSeatsUseCase } from '@/modules/ticketing/application/use-cases/ReserveSeatsUseCase.js';
import { OrderCannotBeCancelledError } from '@/modules/ticketing/domain/errors/OrderCannotBeCancelledError.js';
import { OrderNotFoundError } from '@/modules/ticketing/domain/errors/OrderNotFoundError.js';
import { TicketCannotBeCancelledError } from '@/modules/ticketing/domain/errors/TicketCannotBeCancelledError.js';
import type { IEventCpfQuotaRepository } from '@/modules/ticketing/domain/repositories/IEventCpfQuotaRepository.js';
import type { IOrderRepository } from '@/modules/ticketing/domain/repositories/IOrderRepository.js';
import type { ITicketRepository } from '@/modules/ticketing/domain/repositories/ITicketRepository.js';
import { createTicketingResolvers } from '@/modules/ticketing/presentation/graphql/resolvers.js';
import type { IClock } from '@/shared/application/IClock.js';
import type { IIdempotencyStore } from '@/shared/application/IIdempotencyStore.js';
import type { IOutboxRepository } from '@/shared/application/IOutboxRepository.js';
import type { IRateLimiter } from '@/shared/application/IRateLimiter.js';
import type { IUnitOfWork } from '@/shared/application/IUnitOfWork.js';
import { env } from '@/shared/config/env.js';
import { createRedisClient } from '@/shared/infrastructure/cache/redis.js';
import { RedisIdempotencyStore } from '@/shared/infrastructure/cache/RedisIdempotencyStore.js';
import { RedisRateLimiter } from '@/shared/infrastructure/cache/RedisRateLimiter.js';
import { SystemClock } from '@/shared/infrastructure/clock/SystemClock.js';
import { createDb, createDbPool } from '@/shared/infrastructure/database/db.js';
import { DrizzleUnitOfWork } from '@/shared/infrastructure/database/DrizzleUnitOfWork.js';
import { DrizzleOutboxRepository } from '@/shared/infrastructure/persistence/DrizzleOutboxRepository.js';
import { DomainError } from '@/shared/domain/DomainError.js';
import type { IGraphQLContext } from '@/shared/presentation/graphql/context.js';
import { RedisSeatLockService } from './infrastructure/cache/RedisSeatLockService.js';
import { AesTotpSecretProtector } from './infrastructure/crypto/AesTotpSecretProtector.js';
import { DrizzleEventCpfQuotaRepository } from './infrastructure/persistence/DrizzleEventCpfQuotaRepository.js';
import { DrizzleOrderRepository } from './infrastructure/persistence/DrizzleOrderRepository.js';
import { DrizzleTicketRepository } from './infrastructure/persistence/DrizzleTicketRepository.js';

import type { TPricingTier, TTicketStatus } from '@/modules/ticketing/domain/constants.js';
import type { Ticket } from '@/modules/ticketing/domain/entities/Ticket.js';
import type { ITransactionContext } from '@/shared/application/IUnitOfWork.js';

export interface ITicketingCheckinRecord {
  id: string;
  eventId: string;
  sectorId: string;
  seatId: string | null;
  ownerName: string;
  pricingTier: TPricingTier;
  status: TTicketStatus;
  totpSecret: string;
  transferVersion: number;
  checkedInAt: Date | null;
  checkedInGate: string | null;
}

export interface ITicketingFacade extends IPaymentsTicketingPort {
  listEventTicketsForCheckin(eventId: string): Promise<ITicketingCheckinRecord[]>;
  listEventTicketDeltasForCheckin(
    eventId: string,
    since: Date,
  ): Promise<ITicketingCheckinRecord[]>;
  findTicketForCheckinUpdate(
    ticketId: string,
    tx: ITransactionContext,
  ): Promise<ITicketingCheckinRecord | null>;
  applyTicketCheckinState(
    input: {
      ticketId: string;
      status: TTicketStatus;
      checkedInAt: Date | null;
      checkedInGate: string | null;
    },
    tx: ITransactionContext,
  ): Promise<void>;
}

export interface ITicketingModule {
  facade: ITicketingFacade;
  resolvers: IResolvers<unknown, IGraphQLContext>;
  orderRepository: IOrderRepository;
  ticketRepository: ITicketRepository;
  outboxRepository: IOutboxRepository;
  unitOfWork: IUnitOfWork;
  releaseExpiredReservation: ReleaseExpiredReservationUseCase;
  dispose(): Promise<void>;
}

export interface ITicketingModuleDeps {
  orderRepository: IOrderRepository;
  ticketRepository: ITicketRepository;
  ticketTransferRepository?: ITicketTransferRepository;
  cpfQuotaRepository: IEventCpfQuotaRepository;
  catalogPort: ITicketingCatalogPort;
  identityPort: ITicketingIdentityPort;
  waitingRoomPort?: ITicketingWaitingRoomPort;
  seatLockService: ISeatLockService;
  totpSecretProtector: ITotpSecretProtector;
  outboxRepository: IOutboxRepository;
  idempotencyStore: IIdempotencyStore;
  rateLimiter: IRateLimiter;
  unitOfWork: IUnitOfWork;
  clock?: IClock;
  dispose?: () => Promise<void>;
}

export function createTicketingModuleWithDeps(deps: ITicketingModuleDeps): ITicketingModule {
  const clock = deps.clock ?? new SystemClock();

  const reserveSeats = new ReserveSeatsUseCase(
    deps.orderRepository,
    deps.cpfQuotaRepository,
    deps.catalogPort,
    deps.identityPort,
    deps.seatLockService,
    deps.outboxRepository,
    deps.unitOfWork,
    clock,
    deps.waitingRoomPort,
  );
  const cancelReservation = new CancelReservationUseCase(
    deps.orderRepository,
    deps.cpfQuotaRepository,
    deps.catalogPort,
    deps.seatLockService,
    deps.outboxRepository,
    deps.unitOfWork,
    clock,
  );
  const releaseExpiredReservation = new ReleaseExpiredReservationUseCase(
    deps.orderRepository,
    deps.cpfQuotaRepository,
    deps.catalogPort,
    deps.seatLockService,
    deps.outboxRepository,
    deps.unitOfWork,
    clock,
  );
  const getMyActiveReservation = new GetMyActiveReservationUseCase(deps.orderRepository, clock);
  const getOrderById = new GetOrderByIdUseCase(deps.orderRepository, clock);
  const listMyOrders = new ListMyOrdersUseCase(deps.orderRepository, clock);
  const listMyTickets = new ListMyTicketsUseCase(deps.ticketRepository, deps.totpSecretProtector);
  const transferTicket = new TransferTicketUseCase(
    deps.ticketRepository,
    deps.ticketTransferRepository ?? {
      save: async () => undefined,
    },
    deps.cpfQuotaRepository,
    deps.catalogPort,
    deps.identityPort,
    deps.totpSecretProtector,
    deps.outboxRepository,
    deps.unitOfWork,
    env.CPF_HASH_PEPPER,
    () => clock.now(),
  );
  const listEventOrders = new ListEventOrdersUseCase(
    deps.orderRepository,
    deps.catalogPort,
    deps.identityPort,
    clock,
  );
  const issueTicketsForOrder = new IssueTicketsForOrderUseCase(
    deps.orderRepository,
    deps.ticketRepository,
    deps.cpfQuotaRepository,
    deps.catalogPort,
    deps.identityPort,
    deps.totpSecretProtector,
    deps.outboxRepository,
  );
  const refundPaidOrderInventory = new RefundPaidOrderInventoryUseCase(
    deps.orderRepository,
    deps.ticketRepository,
    deps.cpfQuotaRepository,
    deps.catalogPort,
    deps.identityPort,
    deps.outboxRepository,
  );

  const facade: ITicketingFacade = {
    getOrderForCheckout: async (orderId: string, buyerId: string) => {
      const order = await deps.orderRepository.findById(orderId);
      if (!order || order.buyerId !== buyerId) {
        return null;
      }
      return {
        id: order.id,
        eventId: order.eventId,
        buyerId: order.buyerId,
        status: order.status,
        totalCents: order.totalCents,
        expiresAt: order.expiresAt,
      };
    },
    confirmOrderPaymentAndIssueTickets: async (params, tx) =>
      issueTicketsForOrder.executeInTransaction(params, tx),
    releaseSeatLocks: async (seatIds, buyerId) => {
      if (seatIds.length > 0) {
        await deps.seatLockService.releaseSeats(seatIds, buyerId);
      }
    },
    validateOrderForRefund: async ({ orderId, organizerId }) => {
      const order = await deps.orderRepository.findById(orderId);
      if (!order) {
        throw new OrderNotFoundError(orderId);
      }
      const policy = await deps.catalogPort.findEventReservationPolicy(order.eventId);
      if (!policy || policy.organizerId !== organizerId) {
        class RefundForbiddenError extends DomainError {
          public constructor() {
            super(
              'Apenas o organizador dono do evento pode estornar este pedido.',
              'FORBIDDEN',
              403,
            );
          }
        }
        throw new RefundForbiddenError();
      }
      if (order.status !== 'PAID') {
        throw new OrderCannotBeCancelledError(order.id, order.status);
      }
      const tickets = await deps.ticketRepository.findByOrderItemIds(
        order.items.map((item) => item.id),
      );
      for (const ticket of tickets) {
        if (ticket.status !== 'ACTIVE') {
          throw new TicketCannotBeCancelledError(ticket.id, ticket.status);
        }
      }
      return {
        orderId: order.id,
        eventId: order.eventId,
        buyerId: order.buyerId,
        organizerId,
        totalCents: order.totalCents,
      };
    },
    executePaidOrderRefund: async (params, tx) =>
      refundPaidOrderInventory.executeInTransaction(params, tx),
    listEventTicketsForCheckin: async (eventId: string) => {
      const tickets = await deps.ticketRepository.findByEventId(eventId);
      return tickets.map((ticket: Ticket) => ({
        id: ticket.id,
        eventId: ticket.eventId,
        sectorId: ticket.sectorId,
        seatId: ticket.seatId,
        ownerName: ticket.ownerName,
        pricingTier: ticket.pricingTier,
        status: ticket.status,
        totpSecret: deps.totpSecretProtector.decrypt(ticket.totpSecretEncrypted),
        transferVersion: ticket.transferVersion,
        checkedInAt: ticket.checkedInAt,
        checkedInGate: ticket.checkedInGate,
      }));
    },
    listEventTicketDeltasForCheckin: async (eventId: string, since: Date) => {
      const tickets = await deps.ticketRepository.findByEventIdUpdatedSince(eventId, since);
      return tickets.map((ticket: Ticket) => ({
        id: ticket.id,
        eventId: ticket.eventId,
        sectorId: ticket.sectorId,
        seatId: ticket.seatId,
        ownerName: ticket.ownerName,
        pricingTier: ticket.pricingTier,
        status: ticket.status,
        totpSecret: deps.totpSecretProtector.decrypt(ticket.totpSecretEncrypted),
        transferVersion: ticket.transferVersion,
        checkedInAt: ticket.checkedInAt,
        checkedInGate: ticket.checkedInGate,
      }));
    },
    findTicketForCheckinUpdate: async (ticketId: string, tx: ITransactionContext) => {
      const ticket = await deps.ticketRepository.findByIdForUpdate(ticketId, tx);
      if (!ticket) {
        return null;
      }
      return {
        id: ticket.id,
        eventId: ticket.eventId,
        sectorId: ticket.sectorId,
        seatId: ticket.seatId,
        ownerName: ticket.ownerName,
        pricingTier: ticket.pricingTier,
        status: ticket.status,
        totpSecret: deps.totpSecretProtector.decrypt(ticket.totpSecretEncrypted),
        transferVersion: ticket.transferVersion,
        checkedInAt: ticket.checkedInAt,
        checkedInGate: ticket.checkedInGate,
      };
    },
    applyTicketCheckinState: async (input, tx) => {
      const ticket = await deps.ticketRepository.findByIdForUpdate(input.ticketId, tx);
      if (!ticket) {
        return;
      }
      if (input.status === 'CHECKED_IN' && input.checkedInGate && input.checkedInAt) {
        ticket.checkIn(input.checkedInGate, input.checkedInAt);
      } else if (input.status === 'CONFLICT_FLAGGED') {
        ticket.flagOfflineConflict(
          input.checkedInGate && input.checkedInAt
            ? { gateName: input.checkedInGate, scannedAt: input.checkedInAt }
            : undefined,
        );
      }
      await deps.ticketRepository.updateMany([ticket], tx);
    },
  };

  const resolvers = createTicketingResolvers({
    reserveSeats,
    cancelReservation,
    transferTicket,
    getMyActiveReservation,
    getOrderById,
    listMyOrders,
    listMyTickets,
    listEventOrders,
    idempotencyStore: deps.idempotencyStore,
    rateLimiter: deps.rateLimiter,
  });

  return {
    facade,
    resolvers,
    orderRepository: deps.orderRepository,
    ticketRepository: deps.ticketRepository,
    outboxRepository: deps.outboxRepository,
    unitOfWork: deps.unitOfWork,
    releaseExpiredReservation,
    dispose: async (): Promise<void> => {
      await deps.dispose?.();
    },
  };
}

export function createTicketingModule(params: {
  catalogPort: ITicketingCatalogPort;
  identityPort: ITicketingIdentityPort;
  waitingRoomPort?: ITicketingWaitingRoomPort;
}): ITicketingModule {
  const pool = createDbPool(env.DATABASE_URL);
  const db = createDb(pool);
  const redis = createRedisClient(env.REDIS_URL);
  const clock = new SystemClock();

  return createTicketingModuleWithDeps({
    orderRepository: new DrizzleOrderRepository(db),
    ticketRepository: new DrizzleTicketRepository(db),
    ticketTransferRepository: new DrizzleTicketTransferRepository(db),
    cpfQuotaRepository: new DrizzleEventCpfQuotaRepository(db),
    catalogPort: params.catalogPort,
    identityPort: params.identityPort,
    seatLockService: new RedisSeatLockService(redis),
    totpSecretProtector: new AesTotpSecretProtector(env.TOTP_ENCRYPTION_KEY),
    outboxRepository: new DrizzleOutboxRepository(db),
    idempotencyStore: new RedisIdempotencyStore(redis),
    rateLimiter: new RedisRateLimiter(redis, clock),
    unitOfWork: new DrizzleUnitOfWork(db),
    clock,
    dispose: async (): Promise<void> => {
      await redis.quit();
      await pool.end();
    },
  });
}
