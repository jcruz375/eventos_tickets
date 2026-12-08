import { describe, expect, it } from 'vitest';
import { CpfLimitExceededError } from '@/modules/ticketing/domain/errors/CpfLimitExceededError.js';
import { HalfPriceQuotaExceededError } from '@/modules/ticketing/domain/errors/HalfPriceQuotaExceededError.js';
import { SeatUnavailableError } from '@/modules/ticketing/domain/errors/SeatUnavailableError.js';
import { makeTicketingHarness } from '@/modules/ticketing/application/testing/makeTicketingHarness.js';

describe('ticketing concurrency (in-memory atomic locks)', () => {
  it('allows exactly 1 success and 19 SEAT_UNAVAILABLE out of 20 concurrent reservations on the same seat', async () => {
    const h = makeTicketingHarness();
    const seeded = await h.seedPublishedEvent();
    const targetSeatId = seeded.seats[0]!.id;

    const buyers = Array.from({ length: 20 }, (_, idx) =>
      h.seedBuyer(`22222222-2222-4222-8222-${String(idx + 1).padStart(12, '0')}`),
    );

    const results = await Promise.allSettled(
      buyers.map((buyer) =>
        h.reserveSeats.execute({
          eventId: seeded.event.id,
          buyerId: buyer.id,
          items: [
            {
              sectorId: seeded.seatedSector.id,
              seatId: targetSeatId,
              pricingTier: 'FULL',
            },
          ],
        }),
      ),
    );

    const fulfilled = results.filter((r) => r.status === 'fulfilled');
    const rejected = results.filter((r): r is PromiseRejectedResult => r.status === 'rejected');

    expect(fulfilled).toHaveLength(1);
    expect(rejected).toHaveLength(19);
    for (const failure of rejected) {
      expect(failure.reason).toBeInstanceOf(SeatUnavailableError);
    }

    const seats = await h.seatRepository.findBySectorId(seeded.seatedSector.id);
    expect(seats[0]?.status).toBe('RESERVED');
  });

  it('enforces 40% half-price quota under concurrent requests on distinct seats', async () => {
    const h = makeTicketingHarness();
    const seeded = await h.seedPublishedEvent({ maxTicketsPerCpf: 10 });

    // Sector capacity = 10 -> halfPriceQuota = 4. Dispatch 8 concurrent half-price requests.
    const buyers = Array.from({ length: 8 }, (_, idx) =>
      h.seedBuyer(`33333333-3333-4333-8333-${String(idx + 1).padStart(12, '0')}`),
    );

    const results = await Promise.allSettled(
      buyers.map((buyer, idx) =>
        h.reserveSeats.execute({
          eventId: seeded.event.id,
          buyerId: buyer.id,
          items: [
            {
              sectorId: seeded.seatedSector.id,
              seatId: seeded.seats[idx]!.id,
              pricingTier: 'HALF',
            },
          ],
        }),
      ),
    );

    const fulfilled = results.filter((r) => r.status === 'fulfilled');
    const rejected = results.filter((r): r is PromiseRejectedResult => r.status === 'rejected');

    expect(fulfilled).toHaveLength(4);
    expect(rejected).toHaveLength(4);
    for (const failure of rejected) {
      expect(failure.reason).toBeInstanceOf(HalfPriceQuotaExceededError);
    }
  });

  it('enforces maxTicketsPerCpf when the same buyer submits parallel tabs', async () => {
    const h = makeTicketingHarness();
    const buyer = h.seedBuyer('44444444-4444-4444-8444-444444444444');
    const seeded = await h.seedPublishedEvent({ maxTicketsPerCpf: 2 });

    const results = await Promise.allSettled(
      [0, 1, 2, 3].map((idx) =>
        h.reserveSeats.execute({
          eventId: seeded.event.id,
          buyerId: buyer.id,
          items: [
            {
              sectorId: seeded.seatedSector.id,
              seatId: seeded.seats[idx]!.id,
              pricingTier: 'FULL',
            },
          ],
        }),
      ),
    );

    const fulfilled = results.filter((r) => r.status === 'fulfilled');
    const rejected = results.filter((r): r is PromiseRejectedResult => r.status === 'rejected');

    expect(fulfilled).toHaveLength(2);
    expect(rejected).toHaveLength(2);
    for (const failure of rejected) {
      expect(failure.reason).toBeInstanceOf(CpfLimitExceededError);
    }
  });

  it('rolls over from Batch 1 to Batch 2 and returns slots to Batch 1 when Batch 1 expires', async () => {
    const h = makeTicketingHarness();
    const buyer1 = h.seedBuyer('55555555-5555-4555-8555-555555555551');
    const buyer2 = h.seedBuyer('55555555-5555-4555-8555-555555555552');
    const seeded = await h.seedPublishedEvent();

    // Batch 1 capacity is 2. Reserve 2 seats -> Batch 1 full.
    const order1 = await h.reserveSeats.execute({
      eventId: seeded.event.id,
      buyerId: buyer1.id,
      items: [
        { sectorId: seeded.seatedSector.id, seatId: seeded.seats[0]!.id, pricingTier: 'FULL' },
        { sectorId: seeded.seatedSector.id, seatId: seeded.seats[1]!.id, pricingTier: 'FULL' },
      ],
    });
    expect(order1.items.every((item) => item.batchId === seeded.seatedBatch1.id)).toBe(true);

    // Next reservation spills into Batch 2.
    const order2 = await h.reserveSeats.execute({
      eventId: seeded.event.id,
      buyerId: buyer2.id,
      items: [
        { sectorId: seeded.seatedSector.id, seatId: seeded.seats[2]!.id, pricingTier: 'FULL' },
      ],
    });
    expect(order2.items[0]?.batchId).toBe(seeded.seatedBatch2.id);

    // Expire order1 -> Batch 1 slots return and Batch 1 stays ACTIVE.
    h.clock.advanceSeconds(601);
    await h.releaseExpired.execute({ orderId: order1.id });

    const batches = await h.batchRepository.findBySectorId(seeded.seatedSector.id);
    const b1 = batches.find((b) => b.id === seeded.seatedBatch1.id);
    expect(b1?.reservedCount).toBe(0);
    expect(b1?.status).toBe('ACTIVE');

    // New reservation takes Batch 1 again.
    const order3 = await h.reserveSeats.execute({
      eventId: seeded.event.id,
      buyerId: buyer1.id,
      items: [
        { sectorId: seeded.seatedSector.id, seatId: seeded.seats[0]!.id, pricingTier: 'FULL' },
      ],
    });
    expect(order3.items[0]?.batchId).toBe(seeded.seatedBatch1.id);
  });
});
