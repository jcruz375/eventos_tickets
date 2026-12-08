import type { IUnitOfWork, ITransactionContext } from '@/shared/application/IUnitOfWork.js';
import type { TDrizzleDb } from '@/shared/infrastructure/database/db.js';

export class DrizzleUnitOfWork implements IUnitOfWork {
  public constructor(private readonly db: TDrizzleDb) {}

  public async run<TResult>(work: (tx: ITransactionContext) => Promise<TResult>): Promise<TResult> {
    return this.db.transaction(async (tx) => work({ client: tx }));
  }
}
