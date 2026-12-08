import type { IResolvers } from '@graphql-tools/utils';
import type { IOrderItemOutput, IOrderOutput } from '@/modules/ticketing/application/dtos/types.js';
import type { CancelReservationUseCase } from '@/modules/ticketing/application/use-cases/CancelReservationUseCase.js';
import type { GetMyActiveReservationUseCase } from '@/modules/ticketing/application/use-cases/GetMyActiveReservationUseCase.js';
import type { GetOrderByIdUseCase } from '@/modules/ticketing/application/use-cases/GetOrderByIdUseCase.js';
import type { ReserveSeatsUseCase } from '@/modules/ticketing/application/use-cases/ReserveSeatsUseCase.js';
import { RESERVATION_RATE_LIMIT } from '@/modules/ticketing/domain/constants.js';
import {
  eventIdParamSchema,
  orderIdParamSchema,
  reserveTicketsSchema,
  singleOrderQuerySchema,
} from '@/modules/ticketing/presentation/validators/ticketingValidators.js';
import { executeIdempotent } from '@/shared/application/executeIdempotent.js';
import type { IIdempotencyStore } from '@/shared/application/IIdempotencyStore.js';
import type { IRateLimiter } from '@/shared/application/IRateLimiter.js';
import { RateLimitExceededError } from '@/shared/domain/errors/RateLimitExceededError.js';
import type { IGraphQLContext } from '@/shared/presentation/graphql/context.js';
import { requireAuth } from '@/shared/presentation/graphql/guards.js';

export interface ITicketingResolverDeps {
  reserveSeats: ReserveSeatsUseCase;
  cancelReservation: CancelReservationUseCase;
  getMyActiveReservation: GetMyActiveReservationUseCase;
  getOrderById: GetOrderByIdUseCase;
  idempotencyStore: IIdempotencyStore;
  rateLimiter: IRateLimiter;
}

interface IGraphQLOrderItem {
  id: string;
  orderId: string;
  sectorId: string;
  batchId: string;
  seatId: string | null;
  pricingTier: IOrderItemOutput['pricingTier'];
  unitPriceCents: number;
  status: IOrderItemOutput['status'];
}

interface IGraphQLOrder {
  id: string;
  eventId: string;
  buyerId: string;
  status: IOrderOutput['status'];
  fraudStatus: IOrderOutput['fraudStatus'];
  totalCents: number;
  expiresAt: string;
  remainingSeconds: number;
  paidAt: string | null;
  cancelledAt: string | null;
  createdAt: string;
  items: IGraphQLOrderItem[];
}

function toGraphQLOrder(order: IOrderOutput): IGraphQLOrder {
  return {
    id: order.id,
    eventId: order.eventId,
    buyerId: order.buyerId,
    status: order.status,
    fraudStatus: order.fraudStatus,
    totalCents: order.totalCents,
    expiresAt: order.expiresAt.toISOString(),
    remainingSeconds: order.remainingSeconds,
    paidAt: order.paidAt ? order.paidAt.toISOString() : null,
    cancelledAt: order.cancelledAt ? order.cancelledAt.toISOString() : null,
    createdAt: order.createdAt.toISOString(),
    items: order.items,
  };
}

export function createTicketingResolvers(
  deps: ITicketingResolverDeps,
): IResolvers<unknown, IGraphQLContext> {
  return {
    Query: {
      myActiveReservation: async (
        _parent: unknown,
        args: { eventId: string },
        context: IGraphQLContext,
      ): Promise<IGraphQLOrder | null> => {
        const user = requireAuth(context);
        const parsed = eventIdParamSchema.parse(args);
        const result = await deps.getMyActiveReservation.execute({
          eventId: parsed.eventId,
          buyerId: user.userId,
        });
        return result ? toGraphQLOrder(result) : null;
      },

      order: async (
        _parent: unknown,
        args: { id: string },
        context: IGraphQLContext,
      ): Promise<IGraphQLOrder | null> => {
        const user = requireAuth(context);
        const parsed = singleOrderQuerySchema.parse(args);
        const result = await deps.getOrderById.execute({
          orderId: parsed.id,
          buyerId: user.userId,
        });
        return result ? toGraphQLOrder(result) : null;
      },
    },

    Mutation: {
      reserveTickets: async (
        _parent: unknown,
        args: { input: unknown },
        context: IGraphQLContext,
      ): Promise<IGraphQLOrder> => {
        const user = requireAuth(context);
        const rateLimit = await deps.rateLimiter.consume(
          RESERVATION_RATE_LIMIT.policy,
          user.userId,
          RESERVATION_RATE_LIMIT.limit,
          RESERVATION_RATE_LIMIT.windowSeconds,
        );
        if (!rateLimit.allowed) {
          throw new RateLimitExceededError(rateLimit.retryAfterSeconds);
        }

        const parsed = reserveTicketsSchema.parse(args.input);
        return executeIdempotent<IGraphQLOrder>({
          store: deps.idempotencyStore,
          scope: `reserve:${user.userId}`,
          idempotencyKey: context.idempotencyKey,
          payload: parsed,
          work: async (): Promise<IGraphQLOrder> => {
            const output = await deps.reserveSeats.execute({
              eventId: parsed.eventId,
              buyerId: user.userId,
              idempotencyKey: context.idempotencyKey,
              items: parsed.items.map((item) => ({
                sectorId: item.sectorId,
                seatId: item.seatId ?? null,
                pricingTier: item.pricingTier,
              })),
            });
            return toGraphQLOrder(output);
          },
        });
      },

      cancelReservation: async (
        _parent: unknown,
        args: { orderId: string },
        context: IGraphQLContext,
      ): Promise<IGraphQLOrder> => {
        const user = requireAuth(context);
        const parsed = orderIdParamSchema.parse(args);
        const output = await deps.cancelReservation.execute({
          orderId: parsed.orderId,
          buyerId: user.userId,
        });
        return toGraphQLOrder(output);
      },
    },
  };
}
