import type { IResolvers } from '@graphql-tools/utils';
import type {
  IGetQueueStatusInput,
  IJoinWaitingRoomInput,
  IListQueueAnnouncementsInput,
  IPublishQueueAnnouncementInput,
  IQueueAnnouncementOutput,
  IQueueStatusOutput,
  IValidateQueuePassInput,
} from '@/modules/waiting-room/application/dtos/types.js';
import type { IWaitingRoomStore } from '@/modules/waiting-room/application/ports/IWaitingRoomStore.js';
import { GetQueueStatusUseCase } from '@/modules/waiting-room/application/use-cases/GetQueueStatusUseCase.js';
import { JoinWaitingRoomUseCase } from '@/modules/waiting-room/application/use-cases/JoinWaitingRoomUseCase.js';
import { ListQueueAnnouncementsUseCase } from '@/modules/waiting-room/application/use-cases/ListQueueAnnouncementsUseCase.js';
import { PublishQueueAnnouncementUseCase } from '@/modules/waiting-room/application/use-cases/PublishQueueAnnouncementUseCase.js';
import { ValidateQueuePassUseCase } from '@/modules/waiting-room/application/use-cases/ValidateQueuePassUseCase.js';
import type { IQueueAnnouncementRepository } from '@/modules/waiting-room/domain/repositories/IQueueAnnouncementRepository.js';
import { RedisWaitingRoomStore } from '@/modules/waiting-room/infrastructure/cache/RedisWaitingRoomStore.js';
import { DrizzleQueueAnnouncementRepository } from '@/modules/waiting-room/infrastructure/persistence/DrizzleQueueAnnouncementRepository.js';
import { createWaitingRoomResolvers } from '@/modules/waiting-room/presentation/graphql/resolvers.js';
import type { IClock } from '@/shared/application/IClock.js';
import { env } from '@/shared/config/env.js';
import { createRedisClient } from '@/shared/infrastructure/cache/redis.js';
import { SystemClock } from '@/shared/infrastructure/clock/SystemClock.js';
import { createDb, createDbPool } from '@/shared/infrastructure/database/db.js';
import { InMemoryPubSub } from '@/shared/infrastructure/pubsub/InMemoryPubSub.js';
import type { IPubSub } from '@/shared/infrastructure/pubsub/IPubSub.js';
import { RedisPubSub } from '@/shared/infrastructure/pubsub/RedisPubSub.js';
import type { IGraphQLContext } from '@/shared/presentation/graphql/context.js';

export interface IWaitingRoomFacade {
  joinWaitingRoom(input: IJoinWaitingRoomInput): Promise<IQueueStatusOutput>;
  getQueueStatus(input: IGetQueueStatusInput): Promise<IQueueStatusOutput>;
  validateQueuePass(input: IValidateQueuePassInput): Promise<void>;
  publishAnnouncement(input: IPublishQueueAnnouncementInput): Promise<IQueueAnnouncementOutput>;
  listAnnouncements(input: IListQueueAnnouncementsInput): Promise<IQueueAnnouncementOutput[]>;
  isQueueModeActive(eventId: string): Promise<boolean>;
}

export interface IWaitingRoomModule {
  facade: IWaitingRoomFacade;
  resolvers: IResolvers<unknown, IGraphQLContext>;
  waitingRoomStore: IWaitingRoomStore;
  announcementRepository: IQueueAnnouncementRepository;
  pubSub: IPubSub;
  dispose(): Promise<void>;
}

export interface IWaitingRoomModuleDeps {
  waitingRoomStore: IWaitingRoomStore;
  announcementRepository: IQueueAnnouncementRepository;
  pubSub?: IPubSub;
  clock?: IClock;
  dispose?: () => Promise<void>;
}

export function createWaitingRoomModuleWithDeps(deps: IWaitingRoomModuleDeps): IWaitingRoomModule {
  const clock = deps.clock ?? new SystemClock();
  const pubSub = deps.pubSub ?? new InMemoryPubSub();

  const getQueueStatus = new GetQueueStatusUseCase(
    deps.waitingRoomStore,
    deps.announcementRepository,
  );
  const joinWaitingRoom = new JoinWaitingRoomUseCase(deps.waitingRoomStore, getQueueStatus, clock);
  const validateQueuePass = new ValidateQueuePassUseCase(deps.waitingRoomStore);
  const publishAnnouncement = new PublishQueueAnnouncementUseCase(
    deps.announcementRepository,
    clock,
  );
  const listAnnouncements = new ListQueueAnnouncementsUseCase(deps.announcementRepository);

  const facade: IWaitingRoomFacade = {
    joinWaitingRoom: (input) => joinWaitingRoom.execute(input),
    getQueueStatus: (input) => getQueueStatus.execute(input),
    validateQueuePass: (input) => validateQueuePass.execute(input),
    publishAnnouncement: (input) => publishAnnouncement.execute(input),
    listAnnouncements: (input) => listAnnouncements.execute(input),
    isQueueModeActive: (eventId) => deps.waitingRoomStore.isQueueOpened(eventId),
  };

  const resolvers = createWaitingRoomResolvers({
    joinWaitingRoom,
    getQueueStatus,
    publishAnnouncement,
    listAnnouncements,
    pubSub,
  });

  return {
    facade,
    resolvers,
    waitingRoomStore: deps.waitingRoomStore,
    announcementRepository: deps.announcementRepository,
    pubSub,
    dispose: deps.dispose ?? (async () => undefined),
  };
}

export function createWaitingRoomModule(): IWaitingRoomModule {
  const pool = createDbPool(env.DATABASE_URL);
  const db = createDb(pool);
  const redis = createRedisClient(env.REDIS_URL);
  const pubRedis = createRedisClient(env.REDIS_URL);
  const subRedis = createRedisClient(env.REDIS_URL);
  const pubSub = new RedisPubSub(pubRedis, subRedis);

  const waitingRoomStore = new RedisWaitingRoomStore(redis);
  const announcementRepository = new DrizzleQueueAnnouncementRepository(db);

  return createWaitingRoomModuleWithDeps({
    waitingRoomStore,
    announcementRepository,
    pubSub,
    dispose: async () => {
      await Promise.all([pubSub.close(), redis.quit(), pool.end()]);
    },
  });
}
