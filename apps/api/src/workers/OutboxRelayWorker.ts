import type { IClock } from '@/shared/application/IClock.js';
import type { ILogger } from '@/shared/application/ILogger.js';
import type { IOutboxRecord, IOutboxRepository } from '@/shared/application/IOutboxRepository.js';
import type { IUnitOfWork } from '@/shared/application/IUnitOfWork.js';
import { SystemClock } from '@/shared/infrastructure/clock/SystemClock.js';
import type { IMessageBroker } from '@/shared/infrastructure/messaging/IMessageBroker.js';
import {
  DEFAULT_RESERVATION_DELAY_TTL_MS,
  EXCHANGES,
  ROUTING_KEYS,
} from '@/shared/infrastructure/messaging/topology.js';

export interface IOutboxRelayWorkerOptions {
  batchSize?: number;
  maxRetries?: number;
  pollIntervalMs?: number;
}

function buildAmqpHeaders(record: IOutboxRecord): Record<string, unknown> {
  const headers: Record<string, unknown> = {
    'x-aggregate-type': record.aggregateType,
    'x-event-type': record.eventType,
  };
  if (record.traceContextJson) {
    for (const [key, value] of Object.entries(record.traceContextJson)) {
      headers[key] = value;
    }
  }
  return headers;
}

function resolveDelayTtlMs(record: IOutboxRecord): number {
  const rawSeconds = record.payloadJson.reservationTtlSeconds;
  if (typeof rawSeconds === 'number' && Number.isFinite(rawSeconds) && rawSeconds > 0) {
    return Math.min(DEFAULT_RESERVATION_DELAY_TTL_MS, Math.round(rawSeconds * 1000));
  }
  return DEFAULT_RESERVATION_DELAY_TTL_MS;
}

export class OutboxRelayWorker {
  private readonly batchSize: number;
  private readonly maxRetries: number;
  private readonly pollIntervalMs: number;
  private timer: ReturnType<typeof setInterval> | null = null;
  private isTickRunning = false;

  public constructor(
    private readonly outboxRepository: IOutboxRepository,
    private readonly unitOfWork: IUnitOfWork,
    private readonly messageBroker: IMessageBroker,
    private readonly logger: ILogger,
    private readonly clock: IClock = new SystemClock(),
    options: IOutboxRelayWorkerOptions = {},
  ) {
    this.batchSize = options.batchSize ?? 50;
    this.maxRetries = options.maxRetries ?? 5;
    this.pollIntervalMs = options.pollIntervalMs ?? 1000;
  }

  public async runOnce(): Promise<number> {
    return this.unitOfWork.run(async (tx) => {
      const pending = await this.outboxRepository.claimPendingBatch(this.batchSize, tx);
      if (pending.length === 0) {
        return 0;
      }

      const publishedIds: string[] = [];
      for (const record of pending) {
        try {
          const headers = buildAmqpHeaders(record);
          await this.messageBroker.publish({
            exchange: EXCHANGES.EVENTS_TOPIC,
            routingKey: record.eventType,
            messageId: record.id,
            payload: record.payloadJson,
            headers,
          });

          if (record.eventType === ROUTING_KEYS.RESERVATION_CREATED) {
            await this.messageBroker.publish({
              exchange: EXCHANGES.RESERVATIONS_DELAY,
              routingKey: ROUTING_KEYS.RESERVATION_CREATED,
              messageId: record.id,
              payload: record.payloadJson,
              headers,
              expirationMs: resolveDelayTtlMs(record),
            });
          }

          publishedIds.push(record.id);
        } catch (error: unknown) {
          this.logger.warn(
            { err: error, outboxId: record.id, eventType: record.eventType },
            'Outbox publish failed; scheduling retry',
          );
          await this.outboxRepository.markRetryOrFailed(record.id, this.maxRetries, tx);
        }
      }

      if (publishedIds.length > 0) {
        await this.outboxRepository.markPublished(publishedIds, this.clock.now(), tx);
      }

      return publishedIds.length;
    });
  }

  public start(): void {
    if (this.timer) {
      return;
    }
    this.timer = setInterval(() => {
      if (this.isTickRunning) {
        return;
      }
      this.isTickRunning = true;
      void this.runOnce()
        .catch((error: unknown) => {
          this.logger.warn({ err: error }, 'OutboxRelayWorker tick failed');
        })
        .finally(() => {
          this.isTickRunning = false;
        });
    }, this.pollIntervalMs);
  }

  public stop(): void {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }
}
