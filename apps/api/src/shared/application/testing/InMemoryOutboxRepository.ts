import { randomUUID } from 'node:crypto';
import type { IOutboxRecord, IOutboxRepository } from '@/shared/application/IOutboxRepository.js';
import type { ITransactionContext } from '@/shared/application/IUnitOfWork.js';
import type { IDomainEvent } from '@/shared/domain/IDomainEvent.js';

export class InMemoryOutboxRepository implements IOutboxRepository {
  public readonly records: IOutboxRecord[] = [];

  public async save(
    events: readonly IDomainEvent[],
    tx?: ITransactionContext,
    traceContext: Record<string, string> | null = null,
  ): Promise<void> {
    void tx;
    for (const event of events) {
      this.records.push({
        id: randomUUID(),
        aggregateType: event.aggregateType,
        aggregateId: event.aggregateId,
        eventType: event.eventType,
        payloadJson: { ...event.payload },
        traceContextJson: traceContext ? { ...traceContext } : null,
        status: 'PENDING',
        retryCount: 0,
        createdAt: event.occurredAt,
        publishedAt: null,
      });
    }
  }

  public async claimPendingBatch(limit: number): Promise<IOutboxRecord[]> {
    return this.records
      .filter((record) => record.status === 'PENDING')
      .sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime())
      .slice(0, limit);
  }

  public async markPublished(ids: readonly string[], publishedAt: Date): Promise<void> {
    const idSet = new Set(ids);
    for (const record of this.records) {
      if (idSet.has(record.id)) {
        record.status = 'PUBLISHED';
        record.publishedAt = publishedAt;
      }
    }
  }

  public async markRetryOrFailed(id: string, maxRetries: number): Promise<void> {
    const record = this.records.find((item) => item.id === id);
    if (!record) {
      return;
    }
    record.retryCount += 1;
    if (record.retryCount >= maxRetries) {
      record.status = 'FAILED';
    }
  }
}
