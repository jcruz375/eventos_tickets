import { describe, expect, it } from 'vitest';
import { InvalidBatchConfigError } from '@/modules/catalog/domain/errors/InvalidBatchConfigError.js';
import { TicketBatch } from './TicketBatch.js';

describe('TicketBatch Entity', () => {
  it('creates an active first batch and scheduled subsequent batch', () => {
    const first = TicketBatch.create({
      sectorId: 'sec-1',
      name: '1º Lote',
      sortOrder: 1,
      priceCents: 12000,
      capacity: 100,
    });
    const second = TicketBatch.create({
      sectorId: 'sec-1',
      name: '2º Lote',
      sortOrder: 2,
      priceCents: 15000,
      capacity: 100,
    });

    expect(first.status).toBe('ACTIVE');
    expect(second.status).toBe('SCHEDULED');
    expect(first.remainingCapacity()).toBe(100);
  });

  it('validates temporal window', () => {
    const start = new Date('2026-06-01T10:00:00.000Z');
    const end = new Date('2026-06-10T10:00:00.000Z');

    const batch = TicketBatch.create({
      sectorId: 'sec-1',
      name: 'Lote Promocional',
      sortOrder: 1,
      priceCents: 9000,
      capacity: 50,
      startsAt: start,
      endsAt: end,
    });

    expect(batch.isWithinWindow(new Date('2026-06-05T10:00:00.000Z'))).toBe(true);
    expect(batch.isWithinWindow(new Date('2026-06-11T10:00:00.000Z'))).toBe(false);

    expect(() =>
      TicketBatch.create({
        sectorId: 'sec-1',
        name: 'Lote Inválido',
        sortOrder: 1,
        priceCents: 9000,
        capacity: 50,
        startsAt: end,
        endsAt: start,
      }),
    ).toThrow(InvalidBatchConfigError);
  });
});
