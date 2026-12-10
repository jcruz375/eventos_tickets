import type {
  FraudSignal,
  FraudSignalStatus,
} from '@/modules/antifraud/domain/entities/FraudSignal.js';
import type { IFraudSignalRepository } from '@/modules/antifraud/domain/repositories/IFraudSignalRepository.js';

export class InMemoryFraudSignalRepository implements IFraudSignalRepository {
  public readonly items = new Map<string, FraudSignal>();

  public async save(signal: FraudSignal): Promise<void> {
    this.items.set(signal.id, signal);
  }

  public async findById(id: string): Promise<FraudSignal | null> {
    return this.items.get(id) ?? null;
  }

  public async listByEvent(eventId: string, status?: FraudSignalStatus): Promise<FraudSignal[]> {
    return Array.from(this.items.values())
      .filter((s) => s.props.eventId === eventId && (!status || s.status === status))
      .sort((a, b) => b.props.createdAt.getTime() - a.props.createdAt.getTime());
  }
}
