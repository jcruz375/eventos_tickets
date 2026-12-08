import type { IResolvers } from '@graphql-tools/utils';
import type { ISeatLockService } from '@/modules/ticketing/application/ports/ISeatLockService.js';
import type { ITicketingCatalogPort } from '@/modules/ticketing/application/ports/ITicketingCatalogPort.js';
import type { ITicketingIdentityPort } from '@/modules/ticketing/application/ports/ITicketingIdentityPort.js';
import { CancelReservationUseCase } from '@/modules/ticketing/application/use-cases/CancelReservationUseCase.js';
import { GetMyActiveReservationUseCase } from '@/modules/ticketing/application/use-cases/GetMyActiveReservationUseCase.js';
import { GetOrderByIdUseCase } from '@/modules/ticketing/application/use-cases/GetOrderByIdUseCase.js';
import { ReleaseExpiredReservationUseCase } from '@/modules/ticketing/application/use-cases/ReleaseExpiredReservationUseCase.js';
import { ReserveSeatsUseCase } from '@/modules/ticketing/application/use-cases/ReserveSeatsUseCase.js';
import type { IEventCpfQuotaRepository } from '@/modules/ticketing/domain/repositories/IEventCpfQuotaRepository.js';
import type { IOrderRepository } from '@/modules/ticketing/domain/repositories/IOrderRepository.js';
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
import type { IGraphQLContext } from '@/shared/presentation/graphql/context.js';
import { RedisSeatLockService } from './infrastructure/cache/RedisSeatLockService.js';
import { DrizzleEventCpfQuotaRepository } from './infrastructure/persistence/DrizzleEventCpfQuotaRepository.js';
import { DrizzleOrderRepository } from './infrastructure/persistence/DrizzleOrderRepository.js';

export interface ITicketingModule {
  resolvers: IResolvers<unknown, IGraphQLContext>;
  orderRepository: IOrderRepository;
  outboxRepository: IOutboxRepository;
  unitOfWork: IUnitOfWork;
  releaseExpiredReservation: ReleaseExpiredReservationUseCase;
  dispose(): Promise<void>;
}

export interface ITicketingModuleDeps {
  orderRepository: IOrderRepository;
  cpfQuotaRepository: IEventCpfQuotaRepository;
  catalogPort: ITicketingCatalogPort;
  identityPort: ITicketingIdentityPort;
  seatLockService: ISeatLockService;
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

  const resolvers = createTicketingResolvers({
    reserveSeats,
    cancelReservation,
    getMyActiveReservation,
    getOrderById,
    idempotencyStore: deps.idempotencyStore,
    rateLimiter: deps.rateLimiter,
  });

  return {
    resolvers,
    orderRepository: deps.orderRepository,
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
}): ITicketingModule {
  const pool = createDbPool(env.DATABASE_URL);
  const db = createDb(pool);
  const redis = createRedisClient(env.REDIS_URL);
  const clock = new SystemClock();

  return createTicketingModuleWithDeps({
    orderRepository: new DrizzleOrderRepository(db),
    cpfQuotaRepository: new DrizzleEventCpfQuotaRepository(db),
    catalogPort: params.catalogPort,
    identityPort: params.identityPort,
    seatLockService: new RedisSeatLockService(redis),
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
