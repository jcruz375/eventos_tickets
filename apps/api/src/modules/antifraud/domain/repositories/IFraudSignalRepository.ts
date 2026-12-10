import type {
  FraudSignal,
  FraudSignalStatus,
} from '@/modules/antifraud/domain/entities/FraudSignal.js';

export interface IFraudSignalRepository {
  save(signal: FraudSignal): Promise<void>;
  findById(id: string): Promise<FraudSignal | null>;
  listByEvent(eventId: string, status?: FraudSignalStatus): Promise<FraudSignal[]>;
}
