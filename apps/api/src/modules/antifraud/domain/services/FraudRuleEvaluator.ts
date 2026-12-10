import type { FraudSignalType } from '@/modules/antifraud/domain/entities/FraudSignal.js';

export const FRAUD_FLAG_THRESHOLD = 70;

export interface IFraudEvaluationInput {
  accountsOnSameIpLast15m: number;
  paymentFailuresLast10m: number;
  ticketTransfersLast1h: number;
  cpfLimitExceededAttemptsLast15m: number;
}

export interface IEvaluatedSignal {
  signalType: FraudSignalType;
  score: number;
  details: Record<string, unknown>;
}

export interface IFraudEvaluationResult {
  totalScore: number;
  shouldFlagOrder: boolean;
  signals: IEvaluatedSignal[];
}

export class FraudRuleEvaluator {
  public static evaluate(input: IFraudEvaluationInput): IFraudEvaluationResult {
    const signals: IEvaluatedSignal[] = [];

    if (input.accountsOnSameIpLast15m >= 3) {
      signals.push({
        signalType: 'MULTI_ACCOUNT_SAME_IP',
        score: Math.min(45, input.accountsOnSameIpLast15m * 10),
        details: { accountsOnSameIpLast15m: input.accountsOnSameIpLast15m },
      });
    }

    if (input.paymentFailuresLast10m >= 3) {
      signals.push({
        signalType: 'PAYMENT_FAILURE_BURST',
        score: Math.min(40, input.paymentFailuresLast10m * 10),
        details: { paymentFailuresLast10m: input.paymentFailuresLast10m },
      });
    }

    if (input.ticketTransfersLast1h >= 3) {
      signals.push({
        signalType: 'RAPID_TICKET_TRANSFERS',
        score: Math.min(35, input.ticketTransfersLast1h * 10),
        details: { ticketTransfersLast1h: input.ticketTransfersLast1h },
      });
    }

    if (input.cpfLimitExceededAttemptsLast15m >= 2) {
      signals.push({
        signalType: 'CPF_LIMIT_ABUSE',
        score: Math.min(40, input.cpfLimitExceededAttemptsLast15m * 15),
        details: { cpfLimitExceededAttemptsLast15m: input.cpfLimitExceededAttemptsLast15m },
      });
    }

    const totalScore = Math.min(
      100,
      signals.reduce((acc, s) => acc + s.score, 0),
    );

    return {
      totalScore,
      shouldFlagOrder: totalScore >= FRAUD_FLAG_THRESHOLD,
      signals,
    };
  }
}
