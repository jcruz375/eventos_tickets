import type {
  IIdempotencyStore,
  TIdempotencyAcquireResult,
} from '@/shared/application/IIdempotencyStore.js';

interface IInMemoryIdempotencyEntry {
  status: 'IN_PROGRESS' | 'COMPLETED';
  requestHash: string;
  response?: unknown;
}

export class InMemoryIdempotencyStore implements IIdempotencyStore {
  private readonly records = new Map<string, IInMemoryIdempotencyEntry>();

  private compoundKey(scope: string, key: string): string {
    return `${scope}:${key}`;
  }

  public async acquire<TResult>(
    scope: string,
    key: string,
    requestHash: string,
  ): Promise<TIdempotencyAcquireResult<TResult>> {
    const existing = this.records.get(this.compoundKey(scope, key));
    if (!existing) {
      this.records.set(this.compoundKey(scope, key), {
        status: 'IN_PROGRESS',
        requestHash,
      });
      return { status: 'ACQUIRED' };
    }
    if (existing.requestHash !== requestHash) {
      return { status: 'CONFLICT_PAYLOAD' };
    }
    if (existing.status === 'IN_PROGRESS') {
      return { status: 'CONFLICT_IN_PROGRESS' };
    }
    return { status: 'REPLAY', response: existing.response as TResult };
  }

  public async complete<TResult>(
    scope: string,
    key: string,
    requestHash: string,
    response: TResult,
  ): Promise<void> {
    this.records.set(this.compoundKey(scope, key), {
      status: 'COMPLETED',
      requestHash,
      response,
    });
  }

  public async release(scope: string, key: string): Promise<void> {
    this.records.delete(this.compoundKey(scope, key));
  }
}
