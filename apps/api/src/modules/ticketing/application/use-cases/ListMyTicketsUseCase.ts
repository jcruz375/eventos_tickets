import { toTicketOutput, type ITicketOutput } from '@/modules/ticketing/application/dtos/types.js';
import type { ITicketRepository } from '@/modules/ticketing/domain/repositories/ITicketRepository.js';

export class ListMyTicketsUseCase {
  public constructor(private readonly ticketRepository: ITicketRepository) {}

  public async execute(ownerId: string): Promise<ITicketOutput[]> {
    const tickets = await this.ticketRepository.findByOwnerId(ownerId);
    return tickets.map(toTicketOutput);
  }
}
