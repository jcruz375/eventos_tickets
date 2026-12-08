import { describe, expect, it } from 'vitest';
import { CpfLimitExceededError } from '@/modules/ticketing/domain/errors/CpfLimitExceededError.js';
import { EventSalesNotOpenError } from '@/modules/ticketing/domain/errors/EventSalesNotOpenError.js';
import { HalfPriceQuotaExceededError } from '@/modules/ticketing/domain/errors/HalfPriceQuotaExceededError.js';
import { SeatUnavailableError } from '@/modules/ticketing/domain/errors/SeatUnavailableError.js';
import { makeTicketingHarness } from '@/modules/ticketing/application/testing/makeTicketingHarness.js';

describe('ticketing use cases', () => {
  it('reserves seated and general admission tickets, creates outbox event, and releases on cancel', async () => {
    const h = makeTicketingHarness();
    const buyer = h.seedBuyer('22222222-2222-4222-8222-222222222222');
    const seeded = await h.seedPublishedEvent();

    const order = await h.reserveSeats.execute({
      eventId: seeded.event.id,
      buyerId: buyer.id,
      items: [
        { sectorId: seeded.seatedSector.id, seatId: seeded.seats[0]!.id, pricingTier: 'FULL' },
        { sectorId: seeded.seatedSector.id, seatId: seeded.seats[1]!.id, pricingTier: 'HALF' },
        { sectorId: seeded.gaSector.id, pricingTier: 'FULL' },
      ],
    });

    expect(order.status).toBe('RESERVED');
    expect(order.totalCents).toBe(10000 + 5000 + 8000);
    expect(order.remainingSeconds).toBe(600);
    expect(h.seatLockService.isLocked(seeded.seats[0]!.id)).toBe(true);
    expect(h.seatLockService.isLocked(seeded.seats[1]!.id)).toBe(true);
    expect(h.outboxRepository.records.some((r) => r.eventType === 'reservation.created')).toBe(
      true,
    );

    const cancelled = await h.cancelReservation.execute({
      orderId: order.id,
      buyerId: buyer.id,
    });
    expect(cancelled.status).toBe('CANCELLED');
    expect(h.seatLockService.isLocked(seeded.seats[0]!.id)).toBe(false);
    expect(h.outboxRepository.records.some((r) => r.eventType === 'reservation.cancelled')).toBe(
      true,
    );

    const updatedSeats = await h.seatRepository.findBySectorId(seeded.seatedSector.id);
    expect(updatedSeats[0]!.status).toBe('AVAILABLE');
    expect(updatedSeats[1]!.status).toBe('AVAILABLE');
  });

  it('enforces 40% half-price quota per sector', async () => {
    const h = makeTicketingHarness();
    const buyer1 = h.seedBuyer('22222222-2222-4222-8222-222222222221');
    const buyer2 = h.seedBuyer('22222222-2222-4222-8222-222222222222');
    const seeded = await h.seedPublishedEvent({ maxTicketsPerCpf: 10 });

    // Sector capacity is 10 -> 40% quota = 4 half-price tickets.
    await h.reserveSeats.execute({
      eventId: seeded.event.id,
      buyerId: buyer1.id,
      items: [
        { sectorId: seeded.seatedSector.id, seatId: seeded.seats[0]!.id, pricingTier: 'HALF' },
        { sectorId: seeded.seatedSector.id, seatId: seeded.seats[1]!.id, pricingTier: 'HALF' },
        { sectorId: seeded.seatedSector.id, seatId: seeded.seats[2]!.id, pricingTier: 'HALF' },
        { sectorId: seeded.seatedSector.id, seatId: seeded.seats[3]!.id, pricingTier: 'HALF' },
      ],
    });

    await expect(
      h.reserveSeats.execute({
        eventId: seeded.event.id,
        buyerId: buyer2.id,
        items: [
          { sectorId: seeded.seatedSector.id, seatId: seeded.seats[4]!.id, pricingTier: 'HALF' },
        ],
      }),
    ).rejects.toThrow(HalfPriceQuotaExceededError);

    // Seat lock acquired during failed attempt must be rolled back.
    expect(h.seatLockService.isLocked(seeded.seats[4]!.id)).toBe(false);
  });

  it('enforces maxTicketsPerCpf across multiple reservations and releases on expiration', async () => {
    const h = makeTicketingHarness();
    const buyer = h.seedBuyer('22222222-2222-4222-8222-222222222222');
    const seeded = await h.seedPublishedEvent({ maxTicketsPerCpf: 2 });

    const firstOrder = await h.reserveSeats.execute({
      eventId: seeded.event.id,
      buyerId: buyer.id,
      items: [
        { sectorId: seeded.seatedSector.id, seatId: seeded.seats[0]!.id, pricingTier: 'FULL' },
        { sectorId: seeded.seatedSector.id, seatId: seeded.seats[1]!.id, pricingTier: 'FULL' },
      ],
    });

    await expect(
      h.reserveSeats.execute({
        eventId: seeded.event.id,
        buyerId: buyer.id,
        items: [
          { sectorId: seeded.seatedSector.id, seatId: seeded.seats[2]!.id, pricingTier: 'FULL' },
        ],
      }),
    ).rejects.toThrow(CpfLimitExceededError);

    // Advance 601s and expire firstOrder
    h.clock.advanceSeconds(601);
    const expired = await h.releaseExpired.execute({ orderId: firstOrder.id });
    expect(expired).toEqual({ released: true, status: 'EXPIRED' });

    // Idempotent second call
    const secondExpire = await h.releaseExpired.execute({ orderId: firstOrder.id });
    expect(secondExpire).toEqual({ released: false, status: 'EXPIRED' });

    // Buyer can reserve again now that quota was released
    const nextOrder = await h.reserveSeats.execute({
      eventId: seeded.event.id,
      buyerId: buyer.id,
      items: [
        { sectorId: seeded.seatedSector.id, seatId: seeded.seats[0]!.id, pricingTier: 'FULL' },
      ],
    });
    expect(nextOrder.status).toBe('RESERVED');
  });

  it('rejects reservation before salesOpenAt and rejects already-reserved seat', async () => {
    const h = makeTicketingHarness();
    const buyer1 = h.seedBuyer('22222222-2222-4222-8222-222222222221');
    const buyer2 = h.seedBuyer('22222222-2222-4222-8222-222222222222');

    const futureEvent = await h.seedPublishedEvent({
      salesOpenAt: new Date('2026-06-01T14:00:00.000Z'),
    });
    await expect(
      h.reserveSeats.execute({
        eventId: futureEvent.event.id,
        buyerId: buyer1.id,
        items: [{ sectorId: futureEvent.gaSector.id, pricingTier: 'FULL' }],
      }),
    ).rejects.toThrow(EventSalesNotOpenError);

    const openEvent = await h.seedPublishedEvent();
    await h.reserveSeats.execute({
      eventId: openEvent.event.id,
      buyerId: buyer1.id,
      items: [
        {
          sectorId: openEvent.seatedSector.id,
          seatId: openEvent.seats[0]!.id,
          pricingTier: 'FULL',
        },
      ],
    });

    await expect(
      h.reserveSeats.execute({
        eventId: openEvent.event.id,
        buyerId: buyer2.id,
        items: [
          {
            sectorId: openEvent.seatedSector.id,
            seatId: openEvent.seats[0]!.id,
            pricingTier: 'FULL',
          },
        ],
      }),
    ).rejects.toThrow(SeatUnavailableError);
  });
});
