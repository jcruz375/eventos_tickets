import { describe, expect, it } from 'vitest';
import { InMemoryMessageBroker } from './InMemoryMessageBroker.js';
import { EXCHANGES, QUEUES, ROUTING_KEYS } from './topology.js';

describe('InMemoryMessageBroker', () => {
  it('routes delayed reservation.created to q.reservations.expire when flushed and dead-letters on nack', async () => {
    const broker = new InMemoryMessageBroker();
    const received: string[] = [];

    await broker.consume(QUEUES.RESERVATIONS_EXPIRE, async (msg) => {
      received.push(String(msg.payload.orderId));
      if (msg.payload.orderId === 'fail-order') {
        msg.nack(false);
        return;
      }
      msg.ack();
    });

    await broker.publish({
      exchange: EXCHANGES.RESERVATIONS_DELAY,
      routingKey: ROUTING_KEYS.RESERVATION_CREATED,
      messageId: 'm1',
      payload: { orderId: 'ok-order' },
      expirationMs: 600_000,
    });
    await broker.publish({
      exchange: EXCHANGES.RESERVATIONS_DELAY,
      routingKey: ROUTING_KEYS.RESERVATION_CREATED,
      messageId: 'm2',
      payload: { orderId: 'fail-order' },
      expirationMs: 600_000,
    });

    expect(received).toHaveLength(0);
    const flushed = await broker.flushDueDelayedMessages();
    expect(flushed).toBe(2);
    expect(received).toEqual(['ok-order', 'fail-order']);
    expect(broker.deadLetterQueue).toHaveLength(1);
    expect(broker.deadLetterQueue[0]?.payload.orderId).toBe('fail-order');
  });
});
