import type { IResolvers } from '@graphql-tools/utils';
import type {
  IOrderItemOutput,
  IOrderOutput,
  ITicketOutput,
} from '@/modules/ticketing/application/dtos/types.js';
import type { CancelReservationUseCase } from '@/modules/ticketing/application/use-cases/CancelReservationUseCase.js';
import type { GetMyActiveReservationUseCase } from '@/modules/ticketing/application/use-cases/GetMyActiveReservationUseCase.js';
import type { GetOrderByIdUseCase } from '@/modules/ticketing/application/use-cases/GetOrderByIdUseCase.js';
import type {
  IOrganizerOrderOutput,
  ListEventOrdersUseCase,
} from '@/modules/ticketing/application/use-cases/ListEventOrdersUseCase.js';
import type { ListMyOrdersUseCase } from '@/modules/ticketing/application/use-cases/ListMyOrdersUseCase.js';
import type { ListMyTicketsUseCase } from '@/modules/ticketing/application/use-cases/ListMyTicketsUseCase.js';
import type { ReserveSeatsUseCase } from '@/modules/ticketing/application/use-cases/ReserveSeatsUseCase.js';
import type { TransferTicketUseCase } from '@/modules/ticketing/application/use-cases/TransferTicketUseCase.js';
import { RESERVATION_RATE_LIMIT } from '@/modules/ticketing/domain/constants.js';
import {
  eventIdParamSchema,
  orderIdParamSchema,
  reserveTicketsSchema,
  singleOrderQuerySchema,
  transferTicketSchema,
} from '@/modules/ticketing/presentation/validators/ticketingValidators.js';
import { executeIdempotent } from '@/shared/application/executeIdempotent.js';
import type { IIdempotencyStore } from '@/shared/application/IIdempotencyStore.js';
import type { IRateLimiter } from '@/shared/application/IRateLimiter.js';
import { RateLimitExceededError } from '@/shared/domain/errors/RateLimitExceededError.js';
import type { IGraphQLContext } from '@/shared/presentation/graphql/context.js';
import { requireAuth, requireRole } from '@/shared/presentation/graphql/guards.js';

export interface ITicketingResolverDeps {
  reserveSeats: ReserveSeatsUseCase;
  cancelReservation: CancelReservationUseCase;
  transferTicket: TransferTicketUseCase;
  getMyActiveReservation: GetMyActiveReservationUseCase;
  getOrderById: GetOrderByIdUseCase;
  listMyOrders: ListMyOrdersUseCase;
  listMyTickets: ListMyTicketsUseCase;
  listEventOrders: ListEventOrdersUseCase;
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

interface IGraphQLOrganizerOrder extends IGraphQLOrder {
  buyerName: string;
  buyerCpfMasked: string;
}

function toGraphQLOrganizerOrder(order: IOrganizerOrderOutput): IGraphQLOrganizerOrder {
  return {
    ...toGraphQLOrder(order),
    buyerName: order.buyerName,
    buyerCpfMasked: order.buyerCpfMasked,
  };
}

interface IGraphQLTicket {
  id: string;
  orderItemId: string;
  eventId: string;
  sectorId: string;
  seatId: string | null;
  ownerId: string;
  ownerName: string;
  pricingTier: ITicketOutput['pricingTier'];
  status: ITicketOutput['status'];
  transferVersion: number;
  totpSecret: string | null;
  checkedInAt: string | null;
  checkedInGate: string | null;
  createdAt: string;
}

function toGraphQLTicket(ticket: ITicketOutput): IGraphQLTicket {
  return {
    id: ticket.id,
    orderItemId: ticket.orderItemId,
    eventId: ticket.eventId,
    sectorId: ticket.sectorId,
    seatId: ticket.seatId,
    ownerId: ticket.ownerId,
    ownerName: ticket.ownerName,
    pricingTier: ticket.pricingTier,
    status: ticket.status,
    transferVersion: ticket.transferVersion,
    totpSecret: ticket.totpSecret,
    checkedInAt: ticket.checkedInAt ? ticket.checkedInAt.toISOString() : null,
    checkedInGate: ticket.checkedInGate,
    createdAt: ticket.createdAt.toISOString(),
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

      myOrders: async (
        _parent: unknown,
        _args: unknown,
        context: IGraphQLContext,
      ): Promise<IGraphQLOrder[]> => {
        const user = requireAuth(context);
        const orders = await deps.listMyOrders.execute(user.userId);
        return orders.map(toGraphQLOrder);
      },

      myTickets: async (
        _parent: unknown,
        _args: unknown,
        context: IGraphQLContext,
      ): Promise<IGraphQLTicket[]> => {
        const user = requireAuth(context);
        const tickets = await deps.listMyTickets.execute(user.userId);
        return tickets.map(toGraphQLTicket);
      },

      eventOrders: async (
        _parent: unknown,
        args: { eventId: string },
        context: IGraphQLContext,
      ): Promise<IGraphQLOrganizerOrder[]> => {
        const user = requireRole(context, ['ORGANIZER']);
        const parsed = eventIdParamSchema.parse(args);
        const orders = await deps.listEventOrders.execute(parsed.eventId, user.userId);
        return orders.map(toGraphQLOrganizerOrder);
      },
    },

    Ticket: {
      eventTitle: async (
        parent: IGraphQLTicket,
        _args: unknown,
        context: IGraphQLContext,
      ): Promise<string> => {
        const event = await context.loaders.catalog.eventById.load(parent.eventId);
        return event?.title ?? 'Evento';
      },
      eventVenueName: async (
        parent: IGraphQLTicket,
        _args: unknown,
        context: IGraphQLContext,
      ): Promise<string> => {
        const event = await context.loaders.catalog.eventById.load(parent.eventId);
        return event?.venueName ?? '';
      },
      eventStartsAt: async (
        parent: IGraphQLTicket,
        _args: unknown,
        context: IGraphQLContext,
      ): Promise<string> => {
        const event = await context.loaders.catalog.eventById.load(parent.eventId);
        return event ? event.startsAt : parent.createdAt;
      },
      sectorName: async (
        parent: IGraphQLTicket,
        _args: unknown,
        context: IGraphQLContext,
      ): Promise<string> => {
        const sector = await context.loaders.catalog.sectorById.load(parent.sectorId);
        return sector?.name ?? 'Setor';
      },
      seatCode: async (
        parent: IGraphQLTicket,
        _args: unknown,
        context: IGraphQLContext,
      ): Promise<string | null> => {
        if (!parent.seatId) {
          return null;
        }
        const seat = await context.loaders.catalog.seatById.load(parent.seatId);
        return seat?.code ?? null;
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
              queuePassToken: context.queuePassToken,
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

      transferTicket: async (
        _parent: unknown,
        args: { input: unknown },
        context: IGraphQLContext,
      ): Promise<IGraphQLTicket> => {
        const user = requireAuth(context);
        const parsed = transferTicketSchema.parse(args.input);
        const output = await deps.transferTicket.execute({
          actorUserId: user.userId,
          ticketId: parsed.ticketId,
          recipientEmail: parsed.recipientEmail,
          recipientCpf: parsed.recipientCpf,
        });
        return toGraphQLTicket(output);
      },
    },
  };
}
