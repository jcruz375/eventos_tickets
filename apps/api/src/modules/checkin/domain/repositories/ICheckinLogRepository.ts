import type { CheckinLog } from '@/modules/checkin/domain/entities/CheckinLog.js';
import type { ITransactionContext } from '@/shared/application/IUnitOfWork.js';

export interface ICheckinLogRepository {
  findByClientScanId(clientScanId: string, tx?: ITransactionContext): Promise<CheckinLog | null>;
  save(log: CheckinLog, tx?: ITransactionContext): Promise<void>;
  findConflictsByEventId(eventId: string, limit?: number): Promise<CheckinLog[]>;
}
