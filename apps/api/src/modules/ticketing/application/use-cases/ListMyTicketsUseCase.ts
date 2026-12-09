import { toTicketOutput, type ITicketOutput } from '@/modules/ticketing/application/dtos/types.js';
import type { ITotpSecretProtector } from '@/modules/ticketing/application/ports/ITotpSecretProtector.js';
import type { ITicketRepository } from '@/modules/ticketing/domain/repositories/ITicketRepository.js';

export class ListMyTicketsUseCase {
  public constructor(
    private readonly ticketRepository: ITicketRepository,
    private readonly totpSecretProtector?: ITotpSecretProtector,
  ) {}

  public async execute(ownerId: string): Promise<ITicketOutput[]> {
    const tickets = await this.ticketRepository.findByOwnerId(ownerId);
    return tickets.map((ticket) => {
      const totpSecret =
        this.totpSecretProtector && ticket.ownerId === ownerId && ticket.status === 'ACTIVE'
          ? this.totpSecretProtector.decrypt(ticket.totpSecretEncrypted)
          : null;
      return toTicketOutput(ticket, totpSecret);
    });
  }
}
