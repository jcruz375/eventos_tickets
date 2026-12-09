import type { IResolvers } from '@graphql-tools/utils';
import type { IPaymentOutput } from '@/modules/payments/application/dtos/types.js';
import type { CancelAndRefundOrderUseCase } from '@/modules/payments/application/use-cases/CancelAndRefundOrderUseCase.js';
import type { GetOrderPaymentUseCase } from '@/modules/payments/application/use-cases/GetOrderPaymentUseCase.js';
import type { StartCheckoutUseCase } from '@/modules/payments/application/use-cases/StartCheckoutUseCase.js';
import { CHECKOUT_RATE_LIMIT } from '@/modules/payments/domain/constants.js';
import {
  cancelAndRefundOrderSchema,
  orderPaymentQuerySchema,
  startCheckoutSchema,
} from '@/modules/payments/presentation/validators/paymentsValidators.js';
import { executeIdempotent } from '@/shared/application/executeIdempotent.js';
import type { IIdempotencyStore } from '@/shared/application/IIdempotencyStore.js';
import type { IRateLimiter } from '@/shared/application/IRateLimiter.js';
import { RateLimitExceededError } from '@/shared/domain/errors/RateLimitExceededError.js';
import type { IGraphQLContext } from '@/shared/presentation/graphql/context.js';
import { requireAuth, requireRole } from '@/shared/presentation/graphql/guards.js';

export interface IPaymentsResolverDeps {
  startCheckout: StartCheckoutUseCase;
  getOrderPayment: GetOrderPaymentUseCase;
  cancelAndRefundOrder: CancelAndRefundOrderUseCase;
  idempotencyStore: IIdempotencyStore;
  rateLimiter: IRateLimiter;
}

interface IGraphQLPayment {
  id: string;
  orderId: string;
  method: IPaymentOutput['method'];
  status: IPaymentOutput['status'];
  amountCents: number;
  externalId: string | null;
  failureReason: string | null;
  pixCopyPaste: string | null;
  pixQrPayload: string | null;
  cardLast4: string | null;
  cardBrand: string | null;
  createdAt: string;
  updatedAt: string;
}

function toGraphQLPayment(payment: IPaymentOutput): IGraphQLPayment {
  return {
    id: payment.id,
    orderId: payment.orderId,
    method: payment.method,
    status: payment.status,
    amountCents: payment.amountCents,
    externalId: payment.externalId,
    failureReason: payment.failureReason,
    pixCopyPaste: payment.pixCopyPaste,
    pixQrPayload: payment.pixQrPayload,
    cardLast4: payment.cardLast4,
    cardBrand: payment.cardBrand,
    createdAt: payment.createdAt.toISOString(),
    updatedAt: payment.updatedAt.toISOString(),
  };
}

export function createPaymentsResolvers(
  deps: IPaymentsResolverDeps,
): IResolvers<unknown, IGraphQLContext> {
  return {
    Query: {
      orderPayment: async (
        _parent: unknown,
        args: { orderId: string },
        context: IGraphQLContext,
      ): Promise<IGraphQLPayment | null> => {
        const user = requireAuth(context);
        const parsed = orderPaymentQuerySchema.parse(args);
        const payment = await deps.getOrderPayment.execute({
          orderId: parsed.orderId,
          requesterId: user.userId,
        });
        return payment ? toGraphQLPayment(payment) : null;
      },
    },

    Mutation: {
      startCheckout: async (
        _parent: unknown,
        args: { input: unknown },
        context: IGraphQLContext,
      ): Promise<IGraphQLPayment> => {
        const user = requireAuth(context);
        const rateLimit = await deps.rateLimiter.consume(
          CHECKOUT_RATE_LIMIT.policy,
          user.userId,
          CHECKOUT_RATE_LIMIT.limit,
          CHECKOUT_RATE_LIMIT.windowSeconds,
        );
        if (!rateLimit.allowed) {
          throw new RateLimitExceededError(rateLimit.retryAfterSeconds);
        }

        const parsed = startCheckoutSchema.parse(args.input);
        return executeIdempotent<IGraphQLPayment>({
          store: deps.idempotencyStore,
          scope: `checkout:${user.userId}`,
          idempotencyKey: context.idempotencyKey,
          payload: parsed,
          work: async (): Promise<IGraphQLPayment> => {
            const output = await deps.startCheckout.execute({
              orderId: parsed.orderId,
              buyerId: user.userId,
              method: parsed.method,
              cardHolderName: parsed.cardHolderName ?? null,
              cardLast4: parsed.cardLast4 ?? null,
              cardBrand: parsed.cardBrand ?? null,
              simulateFailure: parsed.simulateFailure,
            });
            return toGraphQLPayment(output);
          },
        });
      },

      cancelAndRefundOrder: async (
        _parent: unknown,
        args: { input: unknown },
        context: IGraphQLContext,
      ): Promise<Record<string, unknown>> => {
        const user = requireRole(context, ['ORGANIZER']);
        const parsed = cancelAndRefundOrderSchema.parse(args.input);
        const order = await deps.cancelAndRefundOrder.execute({
          orderId: parsed.orderId,
          organizerId: user.userId,
          reason: parsed.reason ?? null,
        });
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
      },
    },

    Order: {
      payment: async (
        parent: { id: string },
        _args: unknown,
        context: IGraphQLContext,
      ): Promise<IGraphQLPayment | null> => {
        const payment = await context.loaders.payments.paymentByOrderId.load(parent.id);
        return payment ? toGraphQLPayment(payment) : null;
      },
    },

    OrganizerOrder: {
      payment: async (
        parent: { id: string },
        _args: unknown,
        context: IGraphQLContext,
      ): Promise<IGraphQLPayment | null> => {
        const payment = await context.loaders.payments.paymentByOrderId.load(parent.id);
        return payment ? toGraphQLPayment(payment) : null;
      },
    },
  };
}
