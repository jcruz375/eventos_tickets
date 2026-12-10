import { DomainError } from '@/shared/domain/DomainError.js';

export class TransferCutoffPassedError extends DomainError {
  public constructor(eventId: string, cutoffHours: number) {
    super(
      `Prazo para transferência encerrado (${cutoffHours}h antes do evento).`,
      'TRANSFER_CUTOFF_PASSED',
      409,
      { eventId, cutoffHours },
    );
  }
}
