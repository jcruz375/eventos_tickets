import { describe, expect, it } from 'vitest';
import {
  allocateFromSectorBatches,
  releaseToSectorBatches,
  type IBatchAllocationCandidate,
} from './BatchAllocator.js';
import { BatchCapacityExceededError } from '@/modules/ticketing/domain/errors/BatchCapacityExceededError.js';

function makeBatch(overrides: Partial<IBatchAllocationCandidate> = {}): IBatchAllocationCandidate {
  return {
    id: overrides.id ?? 'b1',
    sectorId: overrides.sectorId ?? 's1',
    name: overrides.name ?? '1º Lote',
    sortOrder: overrides.sortOrder ?? 1,
    priceCents: overrides.priceCents ?? 10000,
    capacity: overrides.capacity ?? 2,
    reservedCount: overrides.reservedCount ?? 0,
    soldCount: overrides.soldCount ?? 0,
    status: overrides.status ?? 'ACTIVE',
    startsAt: overrides.startsAt ?? null,
    endsAt: overrides.endsAt ?? null,
  };
}

describe('BatchAllocator', () => {
  const now = new Date('2026-06-01T12:00:00.000Z');

  it('rolls over to the next batch when current batch reaches capacity and returns slots on expiration', () => {
    const b1 = makeBatch({
      id: 'b1',
      sortOrder: 1,
      capacity: 2,
      priceCents: 10000,
      status: 'ACTIVE',
    });
    const b2 = makeBatch({
      id: 'b2',
      sortOrder: 2,
      capacity: 5,
      priceCents: 15000,
      status: 'SCHEDULED',
    });

    const allocated = allocateFromSectorBatches('s1', [b1, b2], 3, now);

    expect(allocated.units).toEqual([
      { batchId: 'b1', priceCents: 10000 },
      { batchId: 'b1', priceCents: 10000 },
      { batchId: 'b2', priceCents: 15000 },
    ]);
    expect(allocated.updates).toEqual([
      { id: 'b1', reservedCount: 2, soldCount: 0, status: 'ACTIVE' },
      { id: 'b2', reservedCount: 1, soldCount: 0, status: 'ACTIVE' },
    ]);

    const afterAlloc = [
      { ...b1, reservedCount: 2, status: 'ACTIVE' as const },
      { ...b2, reservedCount: 1, status: 'ACTIVE' as const },
    ];
    const released = releaseToSectorBatches(
      's1',
      afterAlloc,
      new Map([
        ['b1', 2],
        ['b2', 1],
      ]),
      now,
    );

    expect(released).toEqual([
      { id: 'b1', reservedCount: 0, soldCount: 0, status: 'ACTIVE' },
      { id: 'b2', reservedCount: 0, soldCount: 0, status: 'SCHEDULED' },
    ]);
  });

  it('respects startsAt/endsAt windows and throws BatchCapacityExceededError when exhausted', () => {
    const expiredBatch = makeBatch({
      id: 'b1',
      sortOrder: 1,
      endsAt: new Date('2026-05-01T00:00:00.000Z'),
    });
    const futureBatch = makeBatch({
      id: 'b2',
      sortOrder: 2,
      status: 'SCHEDULED',
      startsAt: new Date('2026-07-01T00:00:00.000Z'),
    });

    expect(() => allocateFromSectorBatches('s1', [expiredBatch, futureBatch], 1, now)).toThrow(
      BatchCapacityExceededError,
    );
  });
});
