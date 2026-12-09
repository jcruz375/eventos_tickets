import { describe, expect, it, vi } from 'vitest';
import { InMemoryLiveMetricsStore } from '@/modules/monitoring/infrastructure/cache/InMemoryLiveMetricsStore.js';
import { ROUTING_KEYS } from '@/shared/infrastructure/messaging/topology.js';
import { InMemoryPubSub } from '@/shared/infrastructure/pubsub/InMemoryPubSub.js';
import { RealtimeMetricsConsumer } from '@/workers/RealtimeMetricsConsumer.js';

describe('RealtimeMetricsConsumer', () => {
  it('updates live metrics projections and publishes to organizerLiveMetrics channel', async () => {
    const store = new InMemoryLiveMetricsStore();
    const pubSub = new InMemoryPubSub();
    const onBuyerCompleted = vi.fn(async () => undefined);
    const consumer = new RealtimeMetricsConsumer(
      {} as never,
      store,
      pubSub,
      {
        info: vi.fn(),
        warn: vi.fn(),
      },
      onBuyerCompleted,
    );

    const iterator = pubSub.subscribe('metrics:live:evt-1')[Symbol.asyncIterator]();

    await consumer.handleEvent(ROUTING_KEYS.RESERVATION_CREATED, {
      eventId: 'evt-1',
      quantity: 3,
    });
    const first = await iterator.next();
    expect(first.value).toMatchObject({ eventId: 'evt-1', reservedStockCount: 3 });

    await consumer.handleEvent(ROUTING_KEYS.TICKET_ISSUED, {
      eventId: 'evt-1',
      buyerId: 'buyer-1',
      quantity: 2,
    });
    const second = await iterator.next();
    expect(onBuyerCompleted).toHaveBeenCalledWith('evt-1', 'buyer-1');
    expect(second.value).toMatchObject({
      eventId: 'evt-1',
      reservedStockCount: 1,
      salesPerMinute: 2,
    });

    if (iterator.return) {
      await iterator.return();
    }
  });
});
