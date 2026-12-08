import { describe, expect, it } from 'vitest';
import { makeCatalogHarness } from '@/modules/catalog/application/testing/makeCatalogHarness.js';
import { Seat } from '@/modules/catalog/domain/entities/Seat.js';
import { BatchCapacityExceededError } from '@/modules/catalog/domain/errors/BatchCapacityExceededError.js';
import { BatchSortOrderConflictError } from '@/modules/catalog/domain/errors/BatchSortOrderConflictError.js';
import { EventCannotBePublishedError } from '@/modules/catalog/domain/errors/EventCannotBePublishedError.js';
import { EventOwnershipError } from '@/modules/catalog/domain/errors/EventOwnershipError.js';
import { EventSlugAlreadyInUseError } from '@/modules/catalog/domain/errors/EventSlugAlreadyInUseError.js';
import { SeatMatrixLockedError } from '@/modules/catalog/domain/errors/SeatMatrixLockedError.js';

describe('catalog use cases', () => {
  const salesOpenAt = new Date('2026-06-01T12:00:00.000Z');
  const startsAt = new Date('2026-07-01T20:00:00.000Z');

  it('creates event with defaults, sectors, seat matrix, batches and publishes', async () => {
    const h = makeCatalogHarness();

    const event = await h.createEvent.execute({
      organizerId: 'org-1',
      title: 'Turnê Sinfônica 2026',
      venueName: 'Teatro Municipal',
      salesOpenAt,
      startsAt,
    });

    expect(event.maxTicketsPerCpf).toBe(4);
    expect(event.reservationTtlSeconds).toBe(600);
    expect(event.status).toBe('DRAFT');

    const pista = await h.createSector.execute({
      eventId: event.id,
      organizerId: 'org-1',
      name: 'Pista',
      kind: 'GENERAL_ADMISSION',
      capacity: 100,
      svgShape: { kind: 'RECT', x: 50, y: 120, width: 300, height: 140 },
    });
    expect(pista.halfPriceQuota).toBe(40);

    const cadeiras = await h.createSector.execute({
      eventId: event.id,
      organizerId: 'org-1',
      name: 'Cadeira Numerada',
      kind: 'SEATED',
      capacity: 10,
      svgShape: { kind: 'RECT', x: 400, y: 120, width: 300, height: 140 },
    });

    const updatedCadeiras = await h.generateSectorSeats.execute({
      sectorId: cadeiras.id,
      organizerId: 'org-1',
      gridConfig: {
        rows: ['A', 'B'],
        cols: 4,
        aisleAfterCols: [2],
        aisleAfterRows: [],
        blockedCodes: ['B4'],
      },
    });
    expect(updatedCadeiras.capacity).toBe(7);
    expect(updatedCadeiras.halfPriceQuota).toBe(2);

    await h.createTicketBatch.execute({
      sectorId: pista.id,
      organizerId: 'org-1',
      name: '1º Lote',
      sortOrder: 1,
      priceCents: 15000,
      capacity: 60,
    });

    const published = await h.publishEvent.execute({
      eventId: event.id,
      organizerId: 'org-1',
    });
    expect(published.status).toBe('PUBLISHED');

    const publicList = await h.listPublicEvents.execute({ page: 1, limit: 10 });
    expect(publicList.total).toBe(1);
    expect(publicList.items[0]?.id).toBe(event.id);
  });

  it('rejects duplicate slug, unauthorized ownership, and invalid publish', async () => {
    const h = makeCatalogHarness();

    const event = await h.createEvent.execute({
      organizerId: 'org-1',
      title: 'Festival Rock',
      venueName: 'Estádio',
      salesOpenAt,
      startsAt,
    });

    await expect(
      h.createEvent.execute({
        organizerId: 'org-2',
        title: 'Festival Rock',
        venueName: 'Outro Local',
        salesOpenAt,
        startsAt,
      }),
    ).rejects.toThrow(EventSlugAlreadyInUseError);

    await expect(
      h.updateEvent.execute({
        eventId: event.id,
        organizerId: 'org-2',
        title: 'Hack',
      }),
    ).rejects.toThrow(EventOwnershipError);

    await expect(
      h.publishEvent.execute({
        eventId: event.id,
        organizerId: 'org-1',
      }),
    ).rejects.toThrow(EventCannotBePublishedError);
  });

  it('enforces batch capacity cap, unique sortOrder, and locked seat matrix protection', async () => {
    const h = makeCatalogHarness();

    const event = await h.createEvent.execute({
      organizerId: 'org-1',
      title: 'Show VIP',
      venueName: 'Arena',
      salesOpenAt,
      startsAt,
    });

    const sector = await h.createSector.execute({
      eventId: event.id,
      organizerId: 'org-1',
      name: 'Plateia',
      kind: 'SEATED',
      capacity: 4,
      svgShape: { kind: 'RECT', x: 50, y: 120, width: 200, height: 100 },
    });

    await h.createTicketBatch.execute({
      sectorId: sector.id,
      organizerId: 'org-1',
      name: '1º Lote',
      sortOrder: 1,
      priceCents: 10000,
      capacity: 3,
    });

    await expect(
      h.createTicketBatch.execute({
        sectorId: sector.id,
        organizerId: 'org-1',
        name: 'Duplicado',
        sortOrder: 1,
        priceCents: 12000,
        capacity: 1,
      }),
    ).rejects.toThrow(BatchSortOrderConflictError);

    await expect(
      h.createTicketBatch.execute({
        sectorId: sector.id,
        organizerId: 'org-1',
        name: '2º Lote',
        sortOrder: 2,
        priceCents: 15000,
        capacity: 2,
      }),
    ).rejects.toThrow(BatchCapacityExceededError);

    const reservedSeat = Seat.reconstitute(
      {
        sectorId: sector.id,
        rowLabel: 'A',
        colNumber: 1,
        code: 'A1',
        status: 'RESERVED',
        isBlocked: false,
      },
      'seat-reserved-1',
    );
    await h.seatRepository.replaceSectorSeats(sector.id, [reservedSeat]);

    await expect(
      h.generateSectorSeats.execute({
        sectorId: sector.id,
        organizerId: 'org-1',
        gridConfig: {
          rows: ['A'],
          cols: 4,
          aisleAfterCols: [],
          aisleAfterRows: [],
          blockedCodes: [],
        },
      }),
    ).rejects.toThrow(SeatMatrixLockedError);
  });
});
