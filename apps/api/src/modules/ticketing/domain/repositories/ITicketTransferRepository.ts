import type { ITransactionContext } from '@/shared/application/IUnitOfWork.js';

export interface ITicketTransferRecord {
  id: string;
  ticketId: string;
  fromUserId: string;
  toUserId: string;
  toCpfHash: string;
  transferVersion: number;
  createdAt: Date;
}

export interface ITicketTransferRepository {
  save(record: ITicketTransferRecord, tx: ITransactionContext): Promise<void>;
}
