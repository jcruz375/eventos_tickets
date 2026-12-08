import type { EventCpfQuota } from '@/modules/ticketing/domain/entities/EventCpfQuota.js';
import type { ITransactionContext } from '@/shared/application/IUnitOfWork.js';

export interface IEventCpfQuotaRepository {
  ensureAndLock(eventId: string, cpfHash: string, tx: ITransactionContext): Promise<EventCpfQuota>;
  save(quota: EventCpfQuota, tx?: ITransactionContext): Promise<void>;
}
