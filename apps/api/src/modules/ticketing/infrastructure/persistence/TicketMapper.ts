import type { TPricingTier, TTicketStatus } from '@/modules/ticketing/domain/constants.js';
import { Ticket } from '@/modules/ticketing/domain/entities/Ticket.js';
import type { TNewTicketRow, TTicketRow } from './schema.js';

export class TicketMapper {
  public static toDomain(row: TTicketRow): Ticket {
    return Ticket.reconstitute(
      {
        orderItemId: row.orderItemId,
        eventId: row.eventId,
        sectorId: row.sectorId,
        seatId: row.seatId,
        ownerId: row.ownerId,
        ownerCpfHash: row.ownerCpfHash,
        ownerName: row.ownerName,
        pricingTier: row.pricingTier as TPricingTier,
        status: row.status as TTicketStatus,
        totpSecretEncrypted: row.totpSecretEncrypted,
        transferVersion: row.transferVersion,
        checkedInAt: row.checkedInAt,
        checkedInGate: row.checkedInGate,
        createdAt: row.createdAt,
      },
      row.id,
    );
  }

  public static toPersistence(ticket: Ticket): TNewTicketRow {
    return {
      id: ticket.id,
      orderItemId: ticket.orderItemId,
      eventId: ticket.eventId,
      sectorId: ticket.sectorId,
      seatId: ticket.seatId,
      ownerId: ticket.ownerId,
      ownerCpfHash: ticket.ownerCpfHash,
      ownerName: ticket.ownerName,
      pricingTier: ticket.pricingTier,
      status: ticket.status,
      totpSecretEncrypted: ticket.totpSecretEncrypted,
      transferVersion: ticket.transferVersion,
      checkedInAt: ticket.checkedInAt,
      checkedInGate: ticket.checkedInGate,
      createdAt: ticket.createdAt,
    };
  }
}
