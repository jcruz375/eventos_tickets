import type {
  ITicketTransferRecord,
  ITicketTransferRepository,
} from '@/modules/ticketing/domain/repositories/ITicketTransferRepository.js';

export class InMemoryTicketTransferRepository implements ITicketTransferRepository {
  private readonly records: ITicketTransferRecord[] = [];

  public async save(record: ITicketTransferRecord): Promise<void> {
    this.records.push(record);
  }

  public listAll(): ITicketTransferRecord[] {
    return [...this.records];
  }
}
