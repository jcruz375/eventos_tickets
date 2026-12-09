import type { IResolvers } from '@graphql-tools/utils';
import { USER_ROLES } from '@/modules/identity/domain/constants.js';
import type {
  IQueueAnnouncementOutput,
  IQueueStatusOutput,
} from '@/modules/waiting-room/application/dtos/types.js';
import type { GetQueueStatusUseCase } from '@/modules/waiting-room/application/use-cases/GetQueueStatusUseCase.js';
import type { JoinWaitingRoomUseCase } from '@/modules/waiting-room/application/use-cases/JoinWaitingRoomUseCase.js';
import type { ListQueueAnnouncementsUseCase } from '@/modules/waiting-room/application/use-cases/ListQueueAnnouncementsUseCase.js';
import type { PublishQueueAnnouncementUseCase } from '@/modules/waiting-room/application/use-cases/PublishQueueAnnouncementUseCase.js';
import type { IPubSub } from '@/shared/infrastructure/pubsub/IPubSub.js';
import type { ISeatAvailabilityBatchPayload } from '@/shared/infrastructure/pubsub/SeatAvailabilityBatcher.js';
import type { IGraphQLContext } from '@/shared/presentation/graphql/context.js';
import { requireAuth, requireRole } from '@/shared/presentation/graphql/guards.js';

export interface IOrganizerLiveMetricsPayload {
  eventId: string;
  salesPerMinute: number;
  queueSize: number;
  reservedStockCount: number;
  abandonmentRate: number;
  updatedAt: string;
}

export interface IWaitingRoomResolversDeps {
  joinWaitingRoom: JoinWaitingRoomUseCase;
  getQueueStatus: GetQueueStatusUseCase;
  publishAnnouncement: PublishQueueAnnouncementUseCase;
  listAnnouncements: ListQueueAnnouncementsUseCase;
  pubSub: IPubSub;
}

export function createWaitingRoomResolvers(
  deps: IWaitingRoomResolversDeps,
): IResolvers<unknown, IGraphQLContext> {
  return {
    Query: {
      queueStatus: async (
        _parent: unknown,
        args: { eventId: string },
        context: IGraphQLContext,
      ): Promise<IQueueStatusOutput> => {
        const user = requireAuth(context);
        return deps.getQueueStatus.execute({
          eventId: args.eventId,
          userId: user.userId,
        });
      },

      queueAnnouncements: async (
        _parent: unknown,
        args: { eventId: string },
      ): Promise<IQueueAnnouncementOutput[]> => {
        return deps.listAnnouncements.execute({
          eventId: args.eventId,
        });
      },
    },

    Mutation: {
      joinWaitingRoom: async (
        _parent: unknown,
        args: { eventId: string },
        context: IGraphQLContext,
      ): Promise<IQueueStatusOutput> => {
        const user = requireAuth(context);
        const status = await deps.joinWaitingRoom.execute({
          eventId: args.eventId,
          userId: user.userId,
        });
        await deps.pubSub.publish(`queue:status:${args.eventId}:${user.userId}`, status);
        return status;
      },

      publishQueueAnnouncement: async (
        _parent: unknown,
        args: { eventId: string; message: string },
        context: IGraphQLContext,
      ): Promise<IQueueAnnouncementOutput> => {
        const user = requireRole(context, [USER_ROLES.ORGANIZER]);
        const announcement = await deps.publishAnnouncement.execute({
          eventId: args.eventId,
          authorId: user.userId,
          message: args.message,
        });
        await deps.pubSub.publish(`queue:announcement:${args.eventId}`, announcement);
        return announcement;
      },
    },

    Subscription: {
      queueStatus: {
        subscribe: async function* (
          _parent: unknown,
          args: { eventId: string },
          context: IGraphQLContext,
        ): AsyncGenerator<{ queueStatus: IQueueStatusOutput }> {
          const user = requireAuth(context);
          let latestStatus = await deps.getQueueStatus.execute({
            eventId: args.eventId,
            userId: user.userId,
          });
          yield { queueStatus: latestStatus };

          const statusChannel = `queue:status:${args.eventId}:${user.userId}`;
          const announcementChannel = `queue:announcement:${args.eventId}`;
          const statusIter = deps.pubSub
            .subscribe<IQueueStatusOutput>(statusChannel)
            [Symbol.asyncIterator]();
          const announcementIter = deps.pubSub
            .subscribe<IQueueAnnouncementOutput>(announcementChannel)
            [Symbol.asyncIterator]();

          try {
            let nextStatus = statusIter.next();
            let nextAnnouncement = announcementIter.next();

            while (true) {
              const winner = await Promise.race([
                nextStatus.then((res) => ({ kind: 'status' as const, res })),
                nextAnnouncement.then((res) => ({ kind: 'announcement' as const, res })),
              ]);

              if (winner.kind === 'status') {
                if (winner.res.done) {
                  break;
                }
                const incoming = winner.res.value;
                latestStatus = {
                  ...incoming,
                  announcements:
                    incoming.announcements.length > 0
                      ? incoming.announcements
                      : latestStatus.announcements,
                };
                yield { queueStatus: latestStatus };
                nextStatus = statusIter.next();
              } else {
                if (winner.res.done) {
                  break;
                }
                const announcement = winner.res.value;
                latestStatus = {
                  ...latestStatus,
                  announcements: [announcement, ...latestStatus.announcements].slice(0, 20),
                };
                yield { queueStatus: latestStatus };
                nextAnnouncement = announcementIter.next();
              }
            }
          } finally {
            await Promise.all([
              statusIter.return ? statusIter.return() : Promise.resolve(),
              announcementIter.return ? announcementIter.return() : Promise.resolve(),
            ]);
          }
        },
      },

      seatAvailabilityUpdated: {
        subscribe: async function* (
          _parent: unknown,
          args: { eventId: string; sectorId: string },
        ): AsyncGenerator<{ seatAvailabilityUpdated: ISeatAvailabilityBatchPayload }> {
          const channel = `seat:availability:${args.eventId}:${args.sectorId}`;
          const iterator = deps.pubSub
            .subscribe<ISeatAvailabilityBatchPayload>(channel)
            [Symbol.asyncIterator]();
          try {
            while (true) {
              const next = await iterator.next();
              if (next.done) {
                break;
              }
              yield { seatAvailabilityUpdated: next.value };
            }
          } finally {
            if (iterator.return) {
              await iterator.return();
            }
          }
        },
      },

      organizerLiveMetrics: {
        subscribe: async function* (
          _parent: unknown,
          args: { eventId: string },
          context: IGraphQLContext,
        ): AsyncGenerator<{ organizerLiveMetrics: IOrganizerLiveMetricsPayload }> {
          requireRole(context, [USER_ROLES.ORGANIZER]);
          const channel = `metrics:live:${args.eventId}`;
          const iterator = deps.pubSub
            .subscribe<IOrganizerLiveMetricsPayload>(channel)
            [Symbol.asyncIterator]();
          try {
            while (true) {
              const next = await iterator.next();
              if (next.done) {
                break;
              }
              yield { organizerLiveMetrics: next.value };
            }
          } finally {
            if (iterator.return) {
              await iterator.return();
            }
          }
        },
      },
    },
  };
}
