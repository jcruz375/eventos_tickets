import type {
  ITicketTransferRecord,
  ITicketTransferRepository,
} from '@/modules/ticketing/domain/repositories/ITicketTransferRepository.js';
import { ticketTransfers } from './schema.js';
import type { ITransactionContext } from '@/shared/application/IUnitOfWork.js';
import type { TDrizzleDb } from '@/shared/infrastructure/database/db.js';

function resolveExecutor(db: TDrizzleDb, tx?: ITransactionContext): TDrizzleDb {
  return (tx?.client as TDrizzleDb | undefined) ?? db;
}

export class DrizzleTicketTransferRepository implements ITicketTransferRepository {
  public constructor(private readonly db: TDrizzleDb) {}

  public async save(record: ITicketTransferRecord, tx: ITransactionContext): Promise<void> {
    const executor = resolveExecutor(this.db, tx);
    await executor.insert(ticketTransfers).values({
      id: record.id,
      ticketId: record.ticketId,
      fromUserId: record.fromUserId,
      toUserId: record.toUserId,
      toCpfHash: record.toCpfHash,
      transferVersion: record.transferVersion,
      createdAt: record.createdAt,
    });
  }
}
