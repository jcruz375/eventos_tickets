import type { IResolvers } from '@graphql-tools/utils';
import type { FraudSignalStatus } from '@/modules/antifraud/domain/entities/FraudSignal.js';
import type { ListFraudSignalsUseCase } from '@/modules/antifraud/application/use-cases/ListFraudSignalsUseCase.js';
import type { ReviewFraudSignalUseCase } from '@/modules/antifraud/application/use-cases/ReviewFraudSignalUseCase.js';
import type { IGraphQLContext } from '@/shared/presentation/graphql/context.js';

export interface IAntifraudResolverDeps {
  listFraudSignals: ListFraudSignalsUseCase;
  reviewFraudSignal: ReviewFraudSignalUseCase;
}

export function createAntifraudResolvers(
  deps: IAntifraudResolverDeps,
): IResolvers<unknown, IGraphQLContext> {
  return {
    Query: {
      fraudSignals: async (
        _parent,
        args: { eventId: string; status?: FraudSignalStatus },
        context,
      ) => {
        if (!context.currentUser || !['ORGANIZER', 'ADMIN'].includes(context.currentUser.role)) {
          throw new Error('Forbidden');
        }
        const signals = await deps.listFraudSignals.execute(args.eventId, args.status);
        return signals.map((s) => ({
          id: s.props.id,
          orderId: s.props.orderId,
          userId: s.props.userId,
          eventId: s.props.eventId,
          signalType: s.props.signalType,
          score: s.props.score,
          status: s.props.status,
          createdAt: s.props.createdAt,
          reviewedAt: s.props.reviewedAt,
          reviewedBy: s.props.reviewedBy,
        }));
      },
    },
    Mutation: {
      reviewFraudSignal: async (
        _parent,
        args: { signalId: string; decision: 'DISMISSED' | 'CANCELLED' },
        context,
      ) => {
        if (!context.currentUser || !['ORGANIZER', 'ADMIN'].includes(context.currentUser.role)) {
          throw new Error('Forbidden');
        }
        const user = context.currentUser;
        await deps.reviewFraudSignal.execute({
          signalId: args.signalId,
          reviewerId: user.userId,
          decision: args.decision,
        });
        return true;
      },
    },
  };
}
