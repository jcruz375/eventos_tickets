import { describe, expect, it, vi } from 'vitest';
import { InMemoryPubSub } from '@/shared/infrastructure/pubsub/InMemoryPubSub.js';
import {
  SeatAvailabilityBatcher,
  type ISeatAvailabilityBatchPayload,
} from '@/shared/infrastructure/pubsub/SeatAvailabilityBatcher.js';

describe('PubSub & SeatAvailabilityBatcher', () => {
  it('delivers published messages to active subscribers and cleans up on return()', async () => {
    const pubSub = new InMemoryPubSub();
    const iterator = pubSub.subscribe<{ value: number }>('test:channel')[Symbol.asyncIterator]();

    await pubSub.publish('test:channel', { value: 42 });
    const first = await iterator.next();

    expect(first.done).toBe(false);
    expect(first.value).toEqual({ value: 42 });

    if (iterator.return) {
      await iterator.return();
    }
    const afterClose = await iterator.next();
    expect(afterClose.done).toBe(true);
  });

  it('batches seat availability updates within the 1s window', async () => {
    vi.useFakeTimers();
    const pubSub = new InMemoryPubSub();
    const received: ISeatAvailabilityBatchPayload[] = [];

    const iterator = pubSub
      .subscribe<ISeatAvailabilityBatchPayload>('seat:availability:evt-1:sec-1')
      [Symbol.asyncIterator]();

    const consumer = (async () => {
      const next = await iterator.next();
      if (!next.done) {
        received.push(next.value);
      }
    })();

    const batcher = new SeatAvailabilityBatcher(pubSub, 1000);
    batcher.enqueue('evt-1', 'sec-1', [{ seatId: 'seat-1', status: 'RESERVED' }]);
    batcher.enqueue('evt-1', 'sec-1', [{ seatId: 'seat-2', status: 'RESERVED' }]);
    batcher.enqueue('evt-1', 'sec-1', [{ seatId: 'seat-1', status: 'AVAILABLE' }]);

    await vi.advanceTimersByTimeAsync(1000);
    await consumer;

    expect(received).toHaveLength(1);
    expect(received[0]?.updates).toEqual([
      { seatId: 'seat-1', status: 'AVAILABLE' },
      { seatId: 'seat-2', status: 'RESERVED' },
    ]);

    batcher.dispose();
    if (iterator.return) {
      await iterator.return();
    }
    vi.useRealTimers();
  });
});
