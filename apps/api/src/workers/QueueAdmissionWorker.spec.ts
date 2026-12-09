import { describe, expect, it, vi } from 'vitest';
import { QUEUE_PHASE } from '@/modules/waiting-room/domain/constants.js';
import { InMemoryWaitingRoomStore } from '@/modules/waiting-room/infrastructure/cache/InMemoryWaitingRoomStore.js';
import type { IClock } from '@/shared/application/IClock.js';
import { fisherYatesShuffle, QueueAdmissionWorker } from '@/workers/QueueAdmissionWorker.js';

function createFakeClock(iso = '2026-12-08T20:00:05.000Z'): IClock {
  return { now: () => new Date(iso) };
}

describe('QueueAdmissionWorker', () => {
  it('fisherYatesShuffle preserves all elements without duplicates', () => {
    const input = ['u1', 'u2', 'u3', 'u4', 'u5'];
    const shuffled = fisherYatesShuffle(input);

    expect(shuffled).toHaveLength(input.length);
    expect(new Set(shuffled)).toEqual(new Set(input));
  });

  it('seeds waiting room members on salesOpenAt and admits up to maxConcurrentBuyers', async () => {
    const store = new InMemoryWaitingRoomStore();
    await store.addWaitingRoomMember('evt-1', 'u1');
    await store.addWaitingRoomMember('evt-1', 'u2');
    await store.addWaitingRoomMember('evt-1', 'u3');

    const published: Array<{ eventId: string; userId: string; payload: Record<string, unknown> }> =
      [];

    const worker = new QueueAdmissionWorker(
      store,
      async () => [
        {
          eventId: 'evt-1',
          salesOpenAt: new Date('2026-12-08T20:00:00.000Z'),
          maxConcurrentBuyers: 2,
        },
      ],
      {
        publishQueueUpdate: async (eventId, userId, payload) => {
          published.push({ eventId, userId, payload });
        },
      },
      { info: vi.fn(), warn: vi.fn() },
      createFakeClock(),
    );

    await worker.tick();

    expect(await store.isQueueOpened('evt-1')).toBe(true);
    expect(await store.getActiveBuyersCount('evt-1')).toBe(2);
    expect(await store.getQueueSize('evt-1')).toBe(1);
    const inQueueEvents = published.filter((item) => item.payload.phase === QUEUE_PHASE.IN_QUEUE);
    const admittedEvents = published.filter((item) => item.payload.phase === QUEUE_PHASE.ADMITTED);
    expect(inQueueEvents).toHaveLength(3);
    expect(admittedEvents).toHaveLength(2);
    expect(typeof admittedEvents[0]?.payload.queuePassToken).toBe('string');
  });
});
