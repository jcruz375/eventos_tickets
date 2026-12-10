export const EXCHANGES = {
  EVENTS_TOPIC: 'events.topic',
  RESERVATIONS_DELAY: 'reservations.delay',
  EVENTS_DLX: 'events.dlx',
} as const;

export const QUEUES = {
  RESERVATIONS_WAIT_10M: 'q.reservations.wait_10m',
  RESERVATIONS_EXPIRE: 'q.reservations.expire',
  NOTIFICATIONS_EMAIL: 'q.notifications.email',
  METRICS_REALTIME: 'q.metrics.realtime',
  ANTIFRAUD_EVALUATE: 'q.antifraud.evaluate',
  DEAD_LETTER: 'q.dead_letter',
} as const;

export const ROUTING_KEYS = {
  RESERVATION_CREATED: 'reservation.created',
  RESERVATION_EXPIRE_CHECK: 'reservation.expire_check',
  RESERVATION_EXPIRED: 'reservation.expired',
  RESERVATION_CANCELLED: 'reservation.cancelled',
  RESERVATION_EXPIRE_DLQ: 'reservation.expire_check.dlq',
  TICKET_ISSUED: 'ticket.issued',
  TICKET_TRANSFERRED: 'ticket.transferred',
  ORDER_REFUNDED: 'order.refunded',
  PAYMENT_FAILED: 'payment.failed',
  CHECKIN_CONFLICT: 'checkin.conflict',
  CHECKIN_VALIDATED: 'checkin.validated',
  NOTIFICATIONS_EMAIL_DLQ: 'notifications.email.dlq',
  DEAD_LETTER_ALL: '#',
} as const;

export const DEFAULT_RESERVATION_DELAY_TTL_MS = 600_000;

export interface IAmqpTopologyChannel {
  assertExchange(
    exchange: string,
    type: 'direct' | 'topic' | 'fanout' | 'headers',
    options?: { durable?: boolean },
  ): Promise<unknown>;
  assertQueue(
    queue: string,
    options?: { durable?: boolean; arguments?: Record<string, unknown> },
  ): Promise<unknown>;
  bindQueue(queue: string, source: string, pattern: string): Promise<unknown>;
}

export async function assertRabbitMqTopology(
  channel: IAmqpTopologyChannel,
  reservationDelayTtlMs: number = DEFAULT_RESERVATION_DELAY_TTL_MS,
): Promise<void> {
  await channel.assertExchange(EXCHANGES.EVENTS_TOPIC, 'topic', { durable: true });
  await channel.assertExchange(EXCHANGES.RESERVATIONS_DELAY, 'direct', { durable: true });
  await channel.assertExchange(EXCHANGES.EVENTS_DLX, 'topic', { durable: true });

  await channel.assertQueue(QUEUES.DEAD_LETTER, { durable: true });
  await channel.bindQueue(QUEUES.DEAD_LETTER, EXCHANGES.EVENTS_DLX, ROUTING_KEYS.DEAD_LETTER_ALL);

  // Fila de espera de 10 minutos sem consumer: expiração encaminha via DLX para events.topic.
  await channel.assertQueue(QUEUES.RESERVATIONS_WAIT_10M, {
    durable: true,
    arguments: {
      'x-message-ttl': reservationDelayTtlMs,
      'x-dead-letter-exchange': EXCHANGES.EVENTS_TOPIC,
      'x-dead-letter-routing-key': ROUTING_KEYS.RESERVATION_EXPIRE_CHECK,
    },
  });
  await channel.bindQueue(
    QUEUES.RESERVATIONS_WAIT_10M,
    EXCHANGES.RESERVATIONS_DELAY,
    ROUTING_KEYS.RESERVATION_CREATED,
  );

  await channel.assertQueue(QUEUES.RESERVATIONS_EXPIRE, {
    durable: true,
    arguments: {
      'x-dead-letter-exchange': EXCHANGES.EVENTS_DLX,
      'x-dead-letter-routing-key': ROUTING_KEYS.RESERVATION_EXPIRE_DLQ,
    },
  });
  await channel.bindQueue(
    QUEUES.RESERVATIONS_EXPIRE,
    EXCHANGES.EVENTS_TOPIC,
    ROUTING_KEYS.RESERVATION_EXPIRE_CHECK,
  );

  await channel.assertQueue(QUEUES.NOTIFICATIONS_EMAIL, {
    durable: true,
    arguments: {
      'x-dead-letter-exchange': EXCHANGES.EVENTS_DLX,
      'x-dead-letter-routing-key': ROUTING_KEYS.NOTIFICATIONS_EMAIL_DLQ,
    },
  });
  await channel.bindQueue(
    QUEUES.NOTIFICATIONS_EMAIL,
    EXCHANGES.EVENTS_TOPIC,
    ROUTING_KEYS.TICKET_ISSUED,
  );
  await channel.bindQueue(
    QUEUES.NOTIFICATIONS_EMAIL,
    EXCHANGES.EVENTS_TOPIC,
    ROUTING_KEYS.TICKET_TRANSFERRED,
  );
  await channel.bindQueue(
    QUEUES.NOTIFICATIONS_EMAIL,
    EXCHANGES.EVENTS_TOPIC,
    ROUTING_KEYS.ORDER_REFUNDED,
  );

  await channel.assertQueue(QUEUES.METRICS_REALTIME, { durable: true });
  await channel.bindQueue(
    QUEUES.METRICS_REALTIME,
    EXCHANGES.EVENTS_TOPIC,
    ROUTING_KEYS.RESERVATION_CREATED,
  );
  await channel.bindQueue(
    QUEUES.METRICS_REALTIME,
    EXCHANGES.EVENTS_TOPIC,
    ROUTING_KEYS.RESERVATION_EXPIRED,
  );
  await channel.bindQueue(
    QUEUES.METRICS_REALTIME,
    EXCHANGES.EVENTS_TOPIC,
    ROUTING_KEYS.RESERVATION_CANCELLED,
  );
  await channel.bindQueue(
    QUEUES.METRICS_REALTIME,
    EXCHANGES.EVENTS_TOPIC,
    ROUTING_KEYS.TICKET_ISSUED,
  );
  await channel.bindQueue(
    QUEUES.METRICS_REALTIME,
    EXCHANGES.EVENTS_TOPIC,
    ROUTING_KEYS.ORDER_REFUNDED,
  );
  await channel.bindQueue(
    QUEUES.METRICS_REALTIME,
    EXCHANGES.EVENTS_TOPIC,
    ROUTING_KEYS.CHECKIN_CONFLICT,
  );

  await channel.assertQueue(QUEUES.ANTIFRAUD_EVALUATE, { durable: true });
  await channel.bindQueue(
    QUEUES.ANTIFRAUD_EVALUATE,
    EXCHANGES.EVENTS_TOPIC,
    ROUTING_KEYS.RESERVATION_CREATED,
  );
  await channel.bindQueue(
    QUEUES.ANTIFRAUD_EVALUATE,
    EXCHANGES.EVENTS_TOPIC,
    ROUTING_KEYS.PAYMENT_FAILED,
  );
  await channel.bindQueue(
    QUEUES.ANTIFRAUD_EVALUATE,
    EXCHANGES.EVENTS_TOPIC,
    ROUTING_KEYS.TICKET_TRANSFERRED,
  );
}
