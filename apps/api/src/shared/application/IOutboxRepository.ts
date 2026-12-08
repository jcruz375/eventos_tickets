import type { ITransactionContext } from '@/shared/application/IUnitOfWork.js';
import type { IDomainEvent } from '@/shared/domain/IDomainEvent.js';

export type TOutboxStatus = 'PENDING' | 'PUBLISHED' | 'FAILED';

export interface IOutboxRecord {
  id: string;
  aggregateType: string;
  aggregateId: string;
  eventType: string;
  payloadJson: Record<string, unknown>;
  traceContextJson: Record<string, string> | null;
  status: TOutboxStatus;
  retryCount: number;
  createdAt: Date;
  publishedAt: Date | null;
}

export interface IOutboxRepository {
  save(
    events: readonly IDomainEvent[],
    tx?: ITransactionContext,
    traceContext?: Record<string, string> | null,
  ): Promise<void>;
  claimPendingBatch(limit: number, tx: ITransactionContext): Promise<IOutboxRecord[]>;
  markPublished(ids: readonly string[], publishedAt: Date, tx?: ITransactionContext): Promise<void>;
  markRetryOrFailed(id: string, maxRetries: number, tx?: ITransactionContext): Promise<void>;
}
