import { describe, expect, it } from 'vitest';
import { InvalidSectorConfigError } from '@/modules/catalog/domain/errors/InvalidSectorConfigError.js';
import { generateSeatMatrix } from './SeatMatrixGenerator.js';

describe('SeatMatrixGenerator', () => {
  it('generates deterministic seats, normalizes rows/aisles, and marks blocked seats', () => {
    const result = generateSeatMatrix('sec-1', {
      rows: ['a', 'b'],
      cols: 3,
      aisleAfterCols: [1, 99],
      aisleAfterRows: ['a', 'Z'],
      blockedCodes: ['b2', 'NON_EXISTENT'],
    });

    expect(result.seats).toHaveLength(6);
    expect(result.activeCapacity).toBe(5);
    expect(result.normalizedConfig).toEqual({
      rows: ['A', 'B'],
      cols: 3,
      aisleAfterCols: [1],
      aisleAfterRows: ['A'],
      blockedCodes: ['B2'],
    });

    const b2 = result.seats.find((seat) => seat.code === 'B2');
    expect(b2?.isBlocked).toBe(true);
    expect(b2?.status).toBe('BLOCKED');

    const a1 = result.seats.find((seat) => seat.code === 'A1');
    expect(a1?.isBlocked).toBe(false);
    expect(a1?.status).toBe('AVAILABLE');
  });

  it('rejects duplicate row labels or all-blocked grid', () => {
    expect(() =>
      generateSeatMatrix('sec-1', {
        rows: ['A', 'A'],
        cols: 2,
        aisleAfterCols: [],
        aisleAfterRows: [],
        blockedCodes: [],
      }),
    ).toThrow(InvalidSectorConfigError);

    expect(() =>
      generateSeatMatrix('sec-1', {
        rows: ['A'],
        cols: 2,
        aisleAfterCols: [],
        aisleAfterRows: [],
        blockedCodes: ['A1', 'A2'],
      }),
    ).toThrow(InvalidSectorConfigError);
  });
});
