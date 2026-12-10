import type { IResolvers } from '@graphql-tools/utils';
import type { IAntifraudTicketingPort } from '@/modules/antifraud/application/ports/IAntifraudTicketingPort.js';
import { EvaluateFraudSignalsUseCase } from '@/modules/antifraud/application/use-cases/EvaluateFraudSignalsUseCase.js';
import { ListFraudSignalsUseCase } from '@/modules/antifraud/application/use-cases/ListFraudSignalsUseCase.js';
import { ReviewFraudSignalUseCase } from '@/modules/antifraud/application/use-cases/ReviewFraudSignalUseCase.js';
import { AntifraudConsumer } from '@/modules/antifraud/infrastructure/messaging/AntifraudConsumer.js';
import { DrizzleFraudSignalRepository } from '@/modules/antifraud/infrastructure/persistence/DrizzleFraudSignalRepository.js';
import { createAntifraudResolvers } from '@/modules/antifraud/presentation/graphql/resolvers.js';
import type { IClock } from '@/shared/application/IClock.js';
import { SystemClock } from '@/shared/infrastructure/clock/SystemClock.js';
import { createDb, createDbPool } from '@/shared/infrastructure/database/db.js';
import type { IGraphQLContext } from '@/shared/presentation/graphql/context.js';

export interface IAntifraudModule {
  resolvers: IResolvers<unknown, IGraphQLContext>;
  consumer: AntifraudConsumer;
  dispose(): Promise<void>;
}

export function createAntifraudModule(ticketingPort: IAntifraudTicketingPort): IAntifraudModule {
  const pool = createDbPool();
  const db = createDb(pool);
  const clock: IClock = new SystemClock();
  const repo = new DrizzleFraudSignalRepository(db);

  const evaluateFraudSignals = new EvaluateFraudSignalsUseCase(repo, ticketingPort, clock);
  const listFraudSignals = new ListFraudSignalsUseCase(repo);
  const reviewFraudSignal = new ReviewFraudSignalUseCase(repo, ticketingPort, clock);
  const consumer = new AntifraudConsumer(evaluateFraudSignals);

  return {
    resolvers: createAntifraudResolvers({
      listFraudSignals,
      reviewFraudSignal,
    }),
    consumer,
    dispose: async () => {
      await pool.end();
    },
  };
}
