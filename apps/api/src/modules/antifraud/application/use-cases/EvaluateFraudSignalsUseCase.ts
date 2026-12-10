import { randomUUID } from 'node:crypto';
import { FraudSignal } from '@/modules/antifraud/domain/entities/FraudSignal.js';
import type { IFraudSignalRepository } from '@/modules/antifraud/domain/repositories/IFraudSignalRepository.js';
import {
  FraudRuleEvaluator,
  type IFraudEvaluationInput,
} from '@/modules/antifraud/domain/services/FraudRuleEvaluator.js';
import type { IAntifraudTicketingPort } from '@/modules/antifraud/application/ports/IAntifraudTicketingPort.js';
import type { IClock } from '@/shared/application/IClock.js';

export interface IEvaluateFraudSignalsInput extends IFraudEvaluationInput {
  orderId: string;
  userId: string;
  eventId: string;
}

export interface IEvaluateFraudSignalsOutput {
  totalScore: number;
  shouldFlagOrder: boolean;
  createdSignalIds: string[];
}

export class EvaluateFraudSignalsUseCase {
  constructor(
    private readonly fraudSignalRepository: IFraudSignalRepository,
    private readonly ticketingPort: IAntifraudTicketingPort,
    private readonly clock: IClock,
  ) {}

  public async execute(input: IEvaluateFraudSignalsInput): Promise<IEvaluateFraudSignalsOutput> {
    const evaluation = FraudRuleEvaluator.evaluate(input);
    const now = this.clock.now();
    const createdSignalIds: string[] = [];

    for (const signal of evaluation.signals) {
      const entity = new FraudSignal({
        id: randomUUID(),
        orderId: input.orderId,
        userId: input.userId,
        eventId: input.eventId,
        signalType: signal.signalType,
        score: signal.score,
        details: signal.details,
        status: 'OPEN',
        createdAt: now,
        reviewedAt: null,
        reviewedBy: null,
      });
      await this.fraudSignalRepository.save(entity);
      createdSignalIds.push(entity.id);
    }

    if (evaluation.shouldFlagOrder) {
      await this.ticketingPort.updateOrderFraudStatus(input.orderId, 'FLAGGED');
    }

    return {
      totalScore: evaluation.totalScore,
      shouldFlagOrder: evaluation.shouldFlagOrder,
      createdSignalIds,
    };
  }
}
