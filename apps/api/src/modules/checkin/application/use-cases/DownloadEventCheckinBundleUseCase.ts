import type {
  ICheckinBundleTicketDto,
  IDownloadEventCheckinBundleInput,
  IDownloadEventCheckinBundleOutput,
} from '@/modules/checkin/application/dtos/types.js';
import type { ICheckinCatalogPort } from '@/modules/checkin/application/ports/ICheckinCatalogPort.js';
import type { ICheckinTicketingPort } from '@/modules/checkin/application/ports/ICheckinTicketingPort.js';
import { CheckinEventNotFoundError } from '@/modules/checkin/domain/errors/CheckinEventNotFoundError.js';
import { CheckinForbiddenError } from '@/modules/checkin/domain/errors/CheckinForbiddenError.js';
import type { IClock } from '@/shared/application/IClock.js';

export class DownloadEventCheckinBundleUseCase {
  public constructor(
    private readonly catalogPort: ICheckinCatalogPort,
    private readonly ticketingPort: ICheckinTicketingPort,
    private readonly clock: IClock,
  ) {}

  public async execute(
    input: IDownloadEventCheckinBundleInput,
  ): Promise<IDownloadEventCheckinBundleOutput> {
    if (input.actorRole !== 'STAFF' && input.actorRole !== 'ORGANIZER') {
      throw new CheckinForbiddenError();
    }

    const events = await this.catalogPort.findEventsByIds([input.eventId]);
    const event = events[0];
    if (!event) {
      throw new CheckinEventNotFoundError(input.eventId);
    }

    if (input.actorRole === 'ORGANIZER' && event.organizerId !== input.actorId) {
      throw new CheckinForbiddenError('Organizador só pode baixar a base dos próprios eventos.');
    }

    const rawTickets = await this.ticketingPort.listEventTicketsForCheckin(input.eventId);
    const validTickets = rawTickets.filter((ticket) => ticket.status !== 'CANCELLED');

    const sectorIds = [...new Set(validTickets.map((ticket) => ticket.sectorId))];
    const sectors = sectorIds.length > 0 ? await this.catalogPort.findSectorsByIds(sectorIds) : [];
    const sectorNameById = new Map<string, string>(
      sectors.map((sector) => [sector.id, sector.name]),
    );

    const tickets: ICheckinBundleTicketDto[] = validTickets.map((ticket) => ({
      ticketId: ticket.id,
      eventId: ticket.eventId,
      sectorId: ticket.sectorId,
      sectorName: sectorNameById.get(ticket.sectorId) ?? 'Setor',
      seatId: ticket.seatId,
      ownerName: ticket.ownerName,
      pricingTier: ticket.pricingTier,
      status: ticket.status,
      totpSecret: ticket.totpSecret,
      transferVersion: ticket.transferVersion,
      checkedInAt: ticket.checkedInAt ? ticket.checkedInAt.toISOString() : null,
      checkedInGate: ticket.checkedInGate,
    }));

    return {
      eventId: event.id,
      eventTitle: event.title,
      generatedAt: this.clock.now().toISOString(),
      tickets,
    };
  }
}
