import type { ITicketingCheckinRecord } from '@/modules/ticketing/index.js';
import type { TTicketStatus } from '@/modules/ticketing/domain/constants.js';
import type { ITransactionContext } from '@/shared/application/IUnitOfWork.js';

export type ICheckinTicketRecord = ITicketingCheckinRecord;

export interface ICheckinTicketingPort {
  listEventTicketsForCheckin(eventId: string): Promise<ICheckinTicketRecord[]>;
  listEventTicketDeltasForCheckin(eventId: string, since: Date): Promise<ICheckinTicketRecord[]>;
  findTicketForCheckinUpdate(
    ticketId: string,
    tx: ITransactionContext,
  ): Promise<ICheckinTicketRecord | null>;
  applyTicketCheckinState(
    input: {
      ticketId: string;
      status: TTicketStatus;
      checkedInAt: Date | null;
      checkedInGate: string | null;
    },
    tx: ITransactionContext,
  ): Promise<void>;
}
