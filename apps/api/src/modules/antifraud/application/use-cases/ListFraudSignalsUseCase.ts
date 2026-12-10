import type {
  FraudSignal,
  FraudSignalStatus,
} from '@/modules/antifraud/domain/entities/FraudSignal.js';
import type { IFraudSignalRepository } from '@/modules/antifraud/domain/repositories/IFraudSignalRepository.js';

export class ListFraudSignalsUseCase {
  constructor(private readonly fraudSignalRepository: IFraudSignalRepository) {}

  public async execute(eventId: string, status?: FraudSignalStatus): Promise<FraudSignal[]> {
    return this.fraudSignalRepository.listByEvent(eventId, status);
  }
}
