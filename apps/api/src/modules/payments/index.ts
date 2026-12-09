import type { IResolvers } from '@graphql-tools/utils';
import type { Router } from 'express';
import { toPaymentOutput, type IPaymentOutput } from '@/modules/payments/application/dtos/types.js';
import type { IPaymentGateway } from '@/modules/payments/application/ports/IPaymentGateway.js';
import type { IPaymentsTicketingPort } from '@/modules/payments/application/ports/IPaymentsTicketingPort.js';
import { CancelAndRefundOrderUseCase } from '@/modules/payments/application/use-cases/CancelAndRefundOrderUseCase.js';
import { GetOrderPaymentUseCase } from '@/modules/payments/application/use-cases/GetOrderPaymentUseCase.js';
import { ProcessPaymentWebhookUseCase } from '@/modules/payments/application/use-cases/ProcessPaymentWebhookUseCase.js';
import { StartCheckoutUseCase } from '@/modules/payments/application/use-cases/StartCheckoutUseCase.js';
import type { IPaymentRepository } from '@/modules/payments/domain/repositories/IPaymentRepository.js';
import type { IPaymentsLoaderFacade } from '@/modules/payments/presentation/graphql/dataloaders.js';
import { createPaymentsResolvers } from '@/modules/payments/presentation/graphql/resolvers.js';
import { createPaymentsWebhookRouter } from '@/modules/payments/presentation/rest/paymentsWebhookRouter.js';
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
import { HttpMockPaymentGateway } from './infrastructure/gateway/HttpMockPaymentGateway.js';
import { DrizzlePaymentRepository } from './infrastructure/persistence/DrizzlePaymentRepository.js';

export type IPaymentsFacade = IPaymentsLoaderFacade;

export interface IPaymentsModule {
  facade: IPaymentsFacade;
  resolvers: IResolvers<unknown, IGraphQLContext>;
  webhooksRouter: Router;
  paymentRepository: IPaymentRepository;
  dispose(): Promise<void>;
}

export interface IPaymentsModuleDeps {
  paymentRepository: IPaymentRepository;
  paymentGateway: IPaymentGateway;
  ticketingPort: IPaymentsTicketingPort;
  outboxRepository: IOutboxRepository;
  idempotencyStore: IIdempotencyStore;
  rateLimiter: IRateLimiter;
  unitOfWork: IUnitOfWork;
  webhookSecret: string;
  clock?: IClock;
  dispose?: () => Promise<void>;
}

export function createPaymentsModuleWithDeps(deps: IPaymentsModuleDeps): IPaymentsModule {
  const clock = deps.clock ?? new SystemClock();

  const startCheckout = new StartCheckoutUseCase(
    deps.paymentRepository,
    deps.paymentGateway,
    deps.ticketingPort,
    clock,
  );
  const getOrderPayment = new GetOrderPaymentUseCase(deps.paymentRepository, deps.ticketingPort);
  const processPaymentWebhook = new ProcessPaymentWebhookUseCase(
    deps.paymentRepository,
    deps.ticketingPort,
    deps.outboxRepository,
    deps.unitOfWork,
    clock,
  );
  const cancelAndRefundOrder = new CancelAndRefundOrderUseCase(
    deps.paymentRepository,
    deps.paymentGateway,
    deps.ticketingPort,
    deps.unitOfWork,
    clock,
  );

  const resolvers = createPaymentsResolvers({
    startCheckout,
    getOrderPayment,
    cancelAndRefundOrder,
    idempotencyStore: deps.idempotencyStore,
    rateLimiter: deps.rateLimiter,
  });

  const webhooksRouter = createPaymentsWebhookRouter({
    webhookSecret: deps.webhookSecret,
    processPaymentWebhook,
  });

  const facade: IPaymentsFacade = {
    findLatestPaymentsByOrderIds: async (
      orderIds: readonly string[],
    ): Promise<IPaymentOutput[]> => {
      const rows = await deps.paymentRepository.findLatestByOrderIds(orderIds);
      return rows.map(toPaymentOutput);
    },
  };

  return {
    facade,
    resolvers,
    webhooksRouter,
    paymentRepository: deps.paymentRepository,
    dispose: async (): Promise<void> => {
      await deps.dispose?.();
    },
  };
}

export function createPaymentsModule(params: {
  ticketingPort: IPaymentsTicketingPort;
}): IPaymentsModule {
  const pool = createDbPool(env.DATABASE_URL);
  const db = createDb(pool);
  const redis = createRedisClient(env.REDIS_URL);
  const clock = new SystemClock();

  return createPaymentsModuleWithDeps({
    paymentRepository: new DrizzlePaymentRepository(db),
    paymentGateway: new HttpMockPaymentGateway(env.MOCK_GATEWAY_URL),
    ticketingPort: params.ticketingPort,
    outboxRepository: new DrizzleOutboxRepository(db),
    idempotencyStore: new RedisIdempotencyStore(redis),
    rateLimiter: new RedisRateLimiter(redis, clock),
    unitOfWork: new DrizzleUnitOfWork(db),
    webhookSecret: env.PAYMENT_WEBHOOK_SECRET,
    clock,
    dispose: async (): Promise<void> => {
      await redis.quit();
      await pool.end();
    },
  });
}
