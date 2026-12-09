import { describe, expect, it } from 'vitest';
import { Ticket } from '@/modules/ticketing/domain/entities/Ticket.js';
import { TicketCannotBeCancelledError } from '@/modules/ticketing/domain/errors/TicketCannotBeCancelledError.js';

describe('Ticket entity', () => {
  it('issues ACTIVE ticket with transferVersion = 1 and cancels it', () => {
    const ticket = Ticket.issue({
      orderItemId: 'item-1',
      eventId: 'event-1',
      sectorId: 'sector-1',
      seatId: 'seat-1',
      ownerId: 'user-1',
      ownerCpfHash: 'cpf-hash',
      ownerName: 'Maria Silva',
      pricingTier: 'FULL',
      totpSecretEncrypted: 'iv:tag:cipher',
      createdAt: new Date('2026-06-01T12:00:00.000Z'),
    });

    expect(ticket.status).toBe('ACTIVE');
    expect(ticket.transferVersion).toBe(1);

    ticket.cancel();
    expect(ticket.status).toBe('CANCELLED');
    expect(() => ticket.cancel()).toThrow(TicketCannotBeCancelledError);
  });
});
