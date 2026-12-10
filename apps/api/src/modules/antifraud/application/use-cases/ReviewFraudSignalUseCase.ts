import { AntifraudError } from '@/modules/antifraud/domain/errors/AntifraudError.js';
import type { IFraudSignalRepository } from '@/modules/antifraud/domain/repositories/IFraudSignalRepository.js';
import type { IAntifraudTicketingPort } from '@/modules/antifraud/application/ports/IAntifraudTicketingPort.js';
import type { IClock } from '@/shared/application/IClock.js';

export interface IReviewFraudSignalInput {
  signalId: string;
  reviewerId: string;
  decision: 'DISMISSED' | 'CANCELLED';
}

export class ReviewFraudSignalUseCase {
  constructor(
    private readonly fraudSignalRepository: IFraudSignalRepository,
    private readonly ticketingPort: IAntifraudTicketingPort,
    private readonly clock: IClock,
  ) {}

  public async execute(input: IReviewFraudSignalInput): Promise<void> {
    const signal = await this.fraudSignalRepository.findById(input.signalId);
    if (!signal) {
      throw new AntifraudError('SIGNAL_NOT_FOUND', 'Fraud signal not found.');
    }

    signal.review(input.decision, input.reviewerId, this.clock.now());
    await this.fraudSignalRepository.save(signal);

    if (input.decision === 'DISMISSED') {
      await this.ticketingPort.updateOrderFraudStatus(signal.orderId, 'CLEAR');
    } else {
      await this.ticketingPort.updateOrderFraudStatus(signal.orderId, 'BLOCKED');
    }
  }
}
