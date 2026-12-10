import type { IResolvers } from '@graphql-tools/utils';
import type { ICheckinCatalogPort } from '@/modules/checkin/application/ports/ICheckinCatalogPort.js';
import type { ICheckinTicketingPort } from '@/modules/checkin/application/ports/ICheckinTicketingPort.js';
import { DownloadEventCheckinBundleUseCase } from '@/modules/checkin/application/use-cases/DownloadEventCheckinBundleUseCase.js';
import { ListEventCheckinConflictsUseCase } from '@/modules/checkin/application/use-cases/ListEventCheckinConflictsUseCase.js';
import { SyncOfflineCheckinsUseCase } from '@/modules/checkin/application/use-cases/SyncOfflineCheckinsUseCase.js';
import { ValidateTicketOnlineUseCase } from '@/modules/checkin/application/use-cases/ValidateTicketOnlineUseCase.js';
import type { ICheckinLogRepository } from '@/modules/checkin/domain/repositories/ICheckinLogRepository.js';
import { DrizzleCheckinLogRepository } from './infrastructure/persistence/DrizzleCheckinLogRepository.js';
import { createCheckinResolvers } from '@/modules/checkin/presentation/graphql/resolvers.js';
import type { IClock } from '@/shared/application/IClock.js';
import type { IOutboxRepository } from '@/shared/application/IOutboxRepository.js';
import type { IUnitOfWork } from '@/shared/application/IUnitOfWork.js';
import { env } from '@/shared/config/env.js';
import { createRedisClient } from '@/shared/infrastructure/cache/redis.js';
import { SystemClock } from '@/shared/infrastructure/clock/SystemClock.js';
import { createDb, createDbPool } from '@/shared/infrastructure/database/db.js';
import { DrizzleUnitOfWork } from '@/shared/infrastructure/database/DrizzleUnitOfWork.js';
import { DrizzleOutboxRepository } from '@/shared/infrastructure/persistence/DrizzleOutboxRepository.js';
import type { IPubSub } from '@/shared/infrastructure/pubsub/IPubSub.js';
import { RedisPubSub } from '@/shared/infrastructure/pubsub/RedisPubSub.js';
import type { IGraphQLContext } from '@/shared/presentation/graphql/context.js';

export interface ICheckinModule {
  resolvers: IResolvers<unknown, IGraphQLContext>;
  dispose(): Promise<void>;
}

export interface ICheckinModuleDeps {
  catalogPort: ICheckinCatalogPort;
  ticketingPort: ICheckinTicketingPort;
  checkinLogRepository: ICheckinLogRepository;
  outboxRepository: IOutboxRepository;
  unitOfWork: IUnitOfWork;
  pubSub: IPubSub;
  clock?: IClock;
  dispose?: () => Promise<void>;
}

export function createCheckinModuleWithDeps(deps: ICheckinModuleDeps): ICheckinModule {
  const clock = deps.clock ?? new SystemClock();

  const downloadBundle = new DownloadEventCheckinBundleUseCase(
    deps.catalogPort,
    deps.ticketingPort,
    clock,
  );
  const validateOnline = new ValidateTicketOnlineUseCase(
    deps.ticketingPort,
    deps.catalogPort,
    deps.checkinLogRepository,
    deps.unitOfWork,
    clock,
  );
  const syncOffline = new SyncOfflineCheckinsUseCase(
    deps.ticketingPort,
    deps.catalogPort,
    deps.checkinLogRepository,
    deps.outboxRepository,
    {
      publishConflictAlert: async (eventId, alert) => {
        await deps.pubSub.publish(`checkin:conflict:${eventId}`, {
          ...alert,
        });
      },
    },
    deps.unitOfWork,
    clock,
  );
  const listConflicts = new ListEventCheckinConflictsUseCase(
    deps.catalogPort,
    deps.checkinLogRepository,
  );

  const resolvers = createCheckinResolvers({
    downloadBundle,
    validateOnline,
    syncOffline,
    listConflicts,
    pubSub: deps.pubSub,
  });

  return {
    resolvers,
    dispose: async (): Promise<void> => {
      await deps.dispose?.();
    },
  };
}

export function createCheckinModule(params: {
  catalogPort: ICheckinCatalogPort;
  ticketingPort: ICheckinTicketingPort;
  pubSub?: IPubSub;
}): ICheckinModule {
  const pool = createDbPool(env.DATABASE_URL);
  const db = createDb(pool);
  const ownedPub = params.pubSub ? null : createRedisClient(env.REDIS_URL);
  const ownedSub = params.pubSub ? null : createRedisClient(env.REDIS_URL);
  const ownedPubSub = params.pubSub ? null : new RedisPubSub(ownedPub!, ownedSub!);
  const pubSub = params.pubSub ?? ownedPubSub!;

  return createCheckinModuleWithDeps({
    catalogPort: params.catalogPort,
    ticketingPort: params.ticketingPort,
    checkinLogRepository: new DrizzleCheckinLogRepository(db),
    outboxRepository: new DrizzleOutboxRepository(db),
    unitOfWork: new DrizzleUnitOfWork(db),
    pubSub,
    dispose: async (): Promise<void> => {
      await Promise.all([pool.end(), ownedPubSub?.close()]);
    },
  });
}
