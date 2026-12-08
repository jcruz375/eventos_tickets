import { describe, expect, it } from 'vitest';
import { DEFAULT_HALF_PRICE_RATIO } from '@/modules/catalog/domain/constants.js';
import { InvalidSectorConfigError } from '@/modules/catalog/domain/errors/InvalidSectorConfigError.js';
import { Sector } from './Sector.js';

describe('Sector Entity', () => {
  it('computes 40% half-price quota using floor by default', () => {
    const sector = Sector.create({
      eventId: 'evt-1',
      name: 'Pista Premium',
      kind: 'GENERAL_ADMISSION',
      capacity: 101,
      svgShape: { kind: 'RECT', x: 100, y: 120, width: 300, height: 150 },
    });

    expect(sector.halfPriceRatio).toBe(DEFAULT_HALF_PRICE_RATIO);
    expect(sector.halfPriceQuota).toBe(40);
  });

  it('rejects applying seat matrix to GENERAL_ADMISSION sector', () => {
    const sector = Sector.create({
      eventId: 'evt-1',
      name: 'Pista',
      kind: 'GENERAL_ADMISSION',
      capacity: 500,
      svgShape: { kind: 'RECT', x: 50, y: 100, width: 200, height: 100 },
    });

    expect(() =>
      sector.applySeatMatrix(
        { rows: ['A'], cols: 5, aisleAfterCols: [], aisleAfterRows: [], blockedCodes: [] },
        5,
      ),
    ).toThrow(InvalidSectorConfigError);
  });
});
