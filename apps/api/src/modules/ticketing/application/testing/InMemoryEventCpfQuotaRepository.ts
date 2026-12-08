import { EventCpfQuota } from '@/modules/ticketing/domain/entities/EventCpfQuota.js';
import type { IEventCpfQuotaRepository } from '@/modules/ticketing/domain/repositories/IEventCpfQuotaRepository.js';

export class InMemoryEventCpfQuotaRepository implements IEventCpfQuotaRepository {
  private readonly items = new Map<string, EventCpfQuota>();

  private key(eventId: string, cpfHash: string): string {
    return `${eventId}:${cpfHash}`;
  }

  public async ensureAndLock(eventId: string, cpfHash: string): Promise<EventCpfQuota> {
    const key = this.key(eventId, cpfHash);
    const existing = this.items.get(key);
    if (existing) {
      return existing;
    }
    const created = new EventCpfQuota({
      eventId,
      cpfHash,
      reservedCount: 0,
      ownedCount: 0,
    });
    this.items.set(key, created);
    return created;
  }

  public async save(quota: EventCpfQuota): Promise<void> {
    this.items.set(this.key(quota.eventId, quota.cpfHash), quota);
  }
}
