import { describe, expect, it, vi } from 'vitest';
import { executeIdempotent, hashIdempotencyPayload } from './executeIdempotent.js';
import { InMemoryIdempotencyStore } from './testing/InMemoryIdempotencyStore.js';
import { IdempotencyConflictError } from '@/shared/domain/errors/IdempotencyConflictError.js';

describe('executeIdempotent', () => {
  it('produces deterministic hashes regardless of object key order', () => {
    const hash1 = hashIdempotencyPayload({ b: 2, a: { y: 1, x: 0 } });
    const hash2 = hashIdempotencyPayload({ a: { x: 0, y: 1 }, b: 2 });
    expect(hash1).toBe(hash2);
  });

  it('replays the first response and executes work only once', async () => {
    const store = new InMemoryIdempotencyStore();
    const work = vi.fn().mockResolvedValue({ orderId: 'order-1' });

    const first = await executeIdempotent({
      store,
      scope: 'reserve:user-1',
      idempotencyKey: 'idem-123',
      payload: { eventId: 'e1', items: [{ sectorId: 's1' }] },
      work,
    });

    const second = await executeIdempotent({
      store,
      scope: 'reserve:user-1',
      idempotencyKey: 'idem-123',
      payload: { items: [{ sectorId: 's1' }], eventId: 'e1' },
      work,
    });

    expect(first).toEqual({ orderId: 'order-1' });
    expect(second).toEqual({ orderId: 'order-1' });
    expect(work).toHaveBeenCalledTimes(1);
  });

  it('throws IdempotencyConflictError when reusing key with a different payload', async () => {
    const store = new InMemoryIdempotencyStore();

    await executeIdempotent({
      store,
      scope: 'reserve:user-1',
      idempotencyKey: 'idem-123',
      payload: { eventId: 'e1' },
      work: async () => ({ ok: true }),
    });

    await expect(
      executeIdempotent({
        store,
        scope: 'reserve:user-1',
        idempotencyKey: 'idem-123',
        payload: { eventId: 'e2' },
        work: async () => ({ ok: true }),
      }),
    ).rejects.toThrow(IdempotencyConflictError);
  });

  it('releases the key if work throws so the client can retry', async () => {
    const store = new InMemoryIdempotencyStore();

    await expect(
      executeIdempotent({
        store,
        scope: 'reserve:user-1',
        idempotencyKey: 'idem-retry',
        payload: { eventId: 'e1' },
        work: async () => {
          throw new Error('transient');
        },
      }),
    ).rejects.toThrow('transient');

    const retried = await executeIdempotent({
      store,
      scope: 'reserve:user-1',
      idempotencyKey: 'idem-retry',
      payload: { eventId: 'e1' },
      work: async () => ({ ok: true }),
    });

    expect(retried).toEqual({ ok: true });
  });
});
