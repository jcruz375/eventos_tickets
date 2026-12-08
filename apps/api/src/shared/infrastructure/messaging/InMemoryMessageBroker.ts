import type {
  IConsumedMessage,
  IMessageBroker,
  IPublishMessageInput,
  TMessageHandler,
} from '@/shared/infrastructure/messaging/IMessageBroker.js';
import {
  DEFAULT_RESERVATION_DELAY_TTL_MS,
  EXCHANGES,
  QUEUES,
  ROUTING_KEYS,
} from '@/shared/infrastructure/messaging/topology.js';

export interface IDelayedEnvelope {
  messageId: string;
  payload: Record<string, unknown>;
  headers: Record<string, unknown>;
  deliverAtMs: number;
}

export interface IDeadLetterEnvelope {
  messageId: string | null;
  routingKey: string;
  payload: Record<string, unknown>;
  headers: Record<string, unknown>;
}

export class InMemoryMessageBroker implements IMessageBroker {
  public readonly publishedEvents: IPublishMessageInput[] = [];
  public readonly delayedQueue: IDelayedEnvelope[] = [];
  public readonly deadLetterQueue: IDeadLetterEnvelope[] = [];
  private readonly handlers = new Map<string, TMessageHandler>();

  public async connect(): Promise<void> {
    return;
  }

  public async close(): Promise<void> {
    this.handlers.clear();
  }

  public async consume(queue: string, handler: TMessageHandler): Promise<void> {
    this.handlers.set(queue, handler);
  }

  public async publish(input: IPublishMessageInput): Promise<void> {
    this.publishedEvents.push(input);

    if (
      input.exchange === EXCHANGES.RESERVATIONS_DELAY &&
      input.routingKey === ROUTING_KEYS.RESERVATION_CREATED
    ) {
      const ttlMs = input.expirationMs ?? DEFAULT_RESERVATION_DELAY_TTL_MS;
      this.delayedQueue.push({
        messageId: input.messageId,
        payload: { ...input.payload },
        headers: { ...(input.headers ?? {}) },
        deliverAtMs: Date.now() + ttlMs,
      });
      return;
    }

    if (
      input.exchange === EXCHANGES.EVENTS_TOPIC &&
      input.routingKey === ROUTING_KEYS.RESERVATION_EXPIRE_CHECK
    ) {
      await this.dispatchToQueue(
        QUEUES.RESERVATIONS_EXPIRE,
        input.routingKey,
        input.messageId,
        input.payload,
        input.headers ?? {},
      );
    }
  }

  public async flushDueDelayedMessages(nowMs: number = Number.MAX_SAFE_INTEGER): Promise<number> {
    const due: IDelayedEnvelope[] = [];
    const remaining: IDelayedEnvelope[] = [];

    for (const item of this.delayedQueue) {
      if (item.deliverAtMs <= nowMs) {
        due.push(item);
      } else {
        remaining.push(item);
      }
    }

    this.delayedQueue.length = 0;
    this.delayedQueue.push(...remaining);

    for (const item of due) {
      await this.dispatchToQueue(
        QUEUES.RESERVATIONS_EXPIRE,
        ROUTING_KEYS.RESERVATION_EXPIRE_CHECK,
        item.messageId,
        item.payload,
        item.headers,
      );
    }

    return due.length;
  }

  private async dispatchToQueue(
    queue: string,
    routingKey: string,
    messageId: string | null,
    payload: Record<string, unknown>,
    headers: Record<string, unknown>,
  ): Promise<void> {
    const handler = this.handlers.get(queue);
    if (!handler) {
      return;
    }

    let settled = false;
    const msg: IConsumedMessage = {
      messageId,
      routingKey,
      payload,
      headers,
      ack: () => {
        settled = true;
      },
      nack: (requeue = false) => {
        settled = true;
        if (!requeue) {
          this.deadLetterQueue.push({
            messageId,
            routingKey,
            payload,
            headers,
          });
        }
      },
    };

    await handler(msg);
    if (!settled) {
      msg.ack();
    }
  }
}
