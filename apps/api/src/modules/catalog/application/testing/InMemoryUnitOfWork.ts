import type { ITransactionContext, IUnitOfWork } from '@/shared/application/IUnitOfWork.js';

export class InMemoryUnitOfWork implements IUnitOfWork {
  public async run<TResult>(work: (tx: ITransactionContext) => Promise<TResult>): Promise<TResult> {
    return work({ client: null });
  }
}
