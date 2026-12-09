import { describe, expect, it } from 'vitest';
import {
  assertRabbitMqTopology,
  DEFAULT_RESERVATION_DELAY_TTL_MS,
  EXCHANGES,
  QUEUES,
  ROUTING_KEYS,
  type IAmqpTopologyChannel,
} from './topology.js';

describe('assertRabbitMqTopology', () => {
  it('declares exchanges, DLQ, 10m delay queue and expiration queue with proper bindings', async () => {
    const exchanges: Array<{ name: string; type: string }> = [];
    const queues: Array<{ name: string; arguments?: Record<string, unknown> }> = [];
    const bindings: Array<{ queue: string; source: string; pattern: string }> = [];

    const channel: IAmqpTopologyChannel = {
      assertExchange: async (name, type) => {
        exchanges.push({ name, type });
      },
      assertQueue: async (name, options) => {
        queues.push({ name, arguments: options?.arguments });
      },
      bindQueue: async (queue, source, pattern) => {
        bindings.push({ queue, source, pattern });
      },
    };

    await assertRabbitMqTopology(channel);

    expect(exchanges).toEqual([
      { name: EXCHANGES.EVENTS_TOPIC, type: 'topic' },
      { name: EXCHANGES.RESERVATIONS_DELAY, type: 'direct' },
      { name: EXCHANGES.EVENTS_DLX, type: 'topic' },
    ]);

    expect(queues).toEqual([
      { name: QUEUES.DEAD_LETTER, arguments: undefined },
      {
        name: QUEUES.RESERVATIONS_WAIT_10M,
        arguments: {
          'x-message-ttl': DEFAULT_RESERVATION_DELAY_TTL_MS,
          'x-dead-letter-exchange': EXCHANGES.EVENTS_TOPIC,
          'x-dead-letter-routing-key': ROUTING_KEYS.RESERVATION_EXPIRE_CHECK,
        },
      },
      {
        name: QUEUES.RESERVATIONS_EXPIRE,
        arguments: {
          'x-dead-letter-exchange': EXCHANGES.EVENTS_DLX,
          'x-dead-letter-routing-key': ROUTING_KEYS.RESERVATION_EXPIRE_DLQ,
        },
      },
      {
        name: QUEUES.NOTIFICATIONS_EMAIL,
        arguments: {
          'x-dead-letter-exchange': EXCHANGES.EVENTS_DLX,
          'x-dead-letter-routing-key': ROUTING_KEYS.NOTIFICATIONS_EMAIL_DLQ,
        },
      },
      { name: QUEUES.METRICS_REALTIME, arguments: undefined },
    ]);

    expect(bindings).toEqual([
      {
        queue: QUEUES.DEAD_LETTER,
        source: EXCHANGES.EVENTS_DLX,
        pattern: ROUTING_KEYS.DEAD_LETTER_ALL,
      },
      {
        queue: QUEUES.RESERVATIONS_WAIT_10M,
        source: EXCHANGES.RESERVATIONS_DELAY,
        pattern: ROUTING_KEYS.RESERVATION_CREATED,
      },
      {
        queue: QUEUES.RESERVATIONS_EXPIRE,
        source: EXCHANGES.EVENTS_TOPIC,
        pattern: ROUTING_KEYS.RESERVATION_EXPIRE_CHECK,
      },
      {
        queue: QUEUES.NOTIFICATIONS_EMAIL,
        source: EXCHANGES.EVENTS_TOPIC,
        pattern: ROUTING_KEYS.TICKET_ISSUED,
      },
      {
        queue: QUEUES.NOTIFICATIONS_EMAIL,
        source: EXCHANGES.EVENTS_TOPIC,
        pattern: ROUTING_KEYS.TICKET_TRANSFERRED,
      },
      {
        queue: QUEUES.NOTIFICATIONS_EMAIL,
        source: EXCHANGES.EVENTS_TOPIC,
        pattern: ROUTING_KEYS.ORDER_REFUNDED,
      },
      {
        queue: QUEUES.METRICS_REALTIME,
        source: EXCHANGES.EVENTS_TOPIC,
        pattern: ROUTING_KEYS.RESERVATION_CREATED,
      },
      {
        queue: QUEUES.METRICS_REALTIME,
        source: EXCHANGES.EVENTS_TOPIC,
        pattern: ROUTING_KEYS.RESERVATION_EXPIRED,
      },
      {
        queue: QUEUES.METRICS_REALTIME,
        source: EXCHANGES.EVENTS_TOPIC,
        pattern: ROUTING_KEYS.RESERVATION_CANCELLED,
      },
      {
        queue: QUEUES.METRICS_REALTIME,
        source: EXCHANGES.EVENTS_TOPIC,
        pattern: ROUTING_KEYS.TICKET_ISSUED,
      },
      {
        queue: QUEUES.METRICS_REALTIME,
        source: EXCHANGES.EVENTS_TOPIC,
        pattern: ROUTING_KEYS.ORDER_REFUNDED,
      },
    ]);
  });
});
