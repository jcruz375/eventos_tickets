import type { EvaluateFraudSignalsUseCase } from '@/modules/antifraud/application/use-cases/EvaluateFraudSignalsUseCase.js';

export interface IAntifraudQueueMessage {
  orderId: string;
  userId: string;
  eventId: string;
  accountsOnSameIpLast15m?: number;
  paymentFailuresLast10m?: number;
  ticketTransfersLast1h?: number;
  cpfLimitExceededAttemptsLast15m?: number;
}

export class AntifraudConsumer {
  constructor(private readonly evaluateFraudSignals: EvaluateFraudSignalsUseCase) {}

  public async handleMessage(payload: IAntifraudQueueMessage): Promise<void> {
    if (!payload.orderId || !payload.userId || !payload.eventId) {
      return;
    }

    await this.evaluateFraudSignals.execute({
      orderId: payload.orderId,
      userId: payload.userId,
      eventId: payload.eventId,
      accountsOnSameIpLast15m: payload.accountsOnSameIpLast15m ?? 0,
      paymentFailuresLast10m: payload.paymentFailuresLast10m ?? 0,
      ticketTransfersLast1h: payload.ticketTransfersLast1h ?? 0,
      cpfLimitExceededAttemptsLast15m: payload.cpfLimitExceededAttemptsLast15m ?? 0,
    });
  }
}
