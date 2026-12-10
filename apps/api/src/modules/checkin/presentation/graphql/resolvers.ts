import type { IResolvers } from '@graphql-tools/utils';
import type { ICheckinConflictAlertDto } from '@/modules/checkin/application/dtos/types.js';
import type { DownloadEventCheckinBundleUseCase } from '@/modules/checkin/application/use-cases/DownloadEventCheckinBundleUseCase.js';
import type { ListEventCheckinConflictsUseCase } from '@/modules/checkin/application/use-cases/ListEventCheckinConflictsUseCase.js';
import type { SyncOfflineCheckinsUseCase } from '@/modules/checkin/application/use-cases/SyncOfflineCheckinsUseCase.js';
import type { ValidateTicketOnlineUseCase } from '@/modules/checkin/application/use-cases/ValidateTicketOnlineUseCase.js';
import {
  downloadEventCheckinBundleSchema,
  syncOfflineCheckinsSchema,
  validateTicketOnlineSchema,
} from '@/modules/checkin/presentation/validators/checkinValidators.js';
import type { IPubSub } from '@/shared/infrastructure/pubsub/IPubSub.js';
import type { IGraphQLContext } from '@/shared/presentation/graphql/context.js';
import { requireRole } from '@/shared/presentation/graphql/guards.js';

export interface ICheckinResolverDeps {
  downloadBundle: DownloadEventCheckinBundleUseCase;
  validateOnline: ValidateTicketOnlineUseCase;
  syncOffline: SyncOfflineCheckinsUseCase;
  listConflicts: ListEventCheckinConflictsUseCase;
  pubSub: IPubSub;
}

export function createCheckinResolvers(
  deps: ICheckinResolverDeps,
): IResolvers<unknown, IGraphQLContext> {
  return {
    Query: {
      downloadEventCheckinBundle: async (_parent, args, ctx) => {
        const actor = requireRole(ctx, ['STAFF', 'ORGANIZER']);
        const parsed = downloadEventCheckinBundleSchema.parse(args);
        return deps.downloadBundle.execute({
          eventId: parsed.eventId,
          actorId: actor.userId,
          actorRole: actor.role,
        });
      },
      eventCheckinConflicts: async (_parent, args, ctx) => {
        const actor = requireRole(ctx, ['STAFF', 'ORGANIZER']);
        const parsed = downloadEventCheckinBundleSchema.parse(args);
        return deps.listConflicts.execute({
          eventId: parsed.eventId,
          actorId: actor.userId,
          actorRole: actor.role,
        });
      },
    },
    Mutation: {
      validateTicketOnline: async (_parent, args, ctx) => {
        const actor = requireRole(ctx, ['STAFF', 'ORGANIZER']);
        const parsed = validateTicketOnlineSchema.parse(args);
        return deps.validateOnline.execute({
          eventId: parsed.eventId,
          gateSectorId: parsed.gateSectorId,
          gateName: parsed.gateName,
          qrPayload: parsed.qrPayload,
          clientScanId: parsed.clientScanId,
          staffUserId: actor.userId,
          actorRole: actor.role,
        });
      },
      syncOfflineCheckins: async (_parent, args, ctx) => {
        const actor = requireRole(ctx, ['STAFF', 'ORGANIZER']);
        const parsed = syncOfflineCheckinsSchema.parse(args);
        return deps.syncOffline.execute({
          eventId: parsed.eventId,
          staffUserId: actor.userId,
          actorRole: actor.role,
          sinceCursor: parsed.sinceCursor ?? null,
          scans: parsed.scans,
        });
      },
    },
    Subscription: {
      checkinConflictAlert: {
        subscribe: (_parent, args, ctx) => {
          requireRole(ctx, ['STAFF', 'ORGANIZER']);
          const parsed = downloadEventCheckinBundleSchema.parse(args);
          const channel = `checkin:conflict:${parsed.eventId}`;

          async function* stream(): AsyncGenerator<{
            checkinConflictAlert: ICheckinConflictAlertDto;
          }> {
            for await (const payload of deps.pubSub.subscribe<ICheckinConflictAlertDto>(channel)) {
              yield { checkinConflictAlert: payload };
            }
          }

          return stream();
        },
      },
    },
  };
}
