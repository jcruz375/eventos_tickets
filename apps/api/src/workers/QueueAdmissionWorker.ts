import { randomInt, randomUUID } from 'node:crypto';
import type { IWaitingRoomStore } from '@/modules/waiting-room/application/ports/IWaitingRoomStore.js';
import {
  DEFAULT_ADMISSION_RATE_PER_SECOND,
  QUEUE_ADMISSION_INTERVAL_MS,
  QUEUE_PASS_TTL_SECONDS,
  QUEUE_PHASE,
  WAITING_ROOM_LOCK_TTL_SECONDS,
} from '@/modules/waiting-room/domain/constants.js';
import type { IClock } from '@/shared/application/IClock.js';

export interface IQueueEventConfig {
  eventId: string;
  salesOpenAt: Date;
  maxConcurrentBuyers: number;
}

export interface IQueueAdmissionLogger {
  info(data: Record<string, unknown>, message: string): void;
  warn(data: Record<string, unknown>, message: string): void;
}

export interface IQueueAdmissionPublisher {
  publishQueueUpdate(
    eventId: string,
    userId: string,
    payload: Record<string, unknown>,
  ): Promise<void>;
}

export function fisherYatesShuffle(items: string[]): string[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = randomInt(0, i + 1);
    const current = result[i];
    const target = result[j];
    if (current !== undefined && target !== undefined) {
      result[i] = target;
      result[j] = current;
    }
  }
  return result;
}

export class QueueAdmissionWorker {
  private timer: NodeJS.Timeout | null = null;
  private isTicking = false;

  public constructor(
    private readonly waitingRoomStore: IWaitingRoomStore,
    private readonly listActiveQueueEvents: () => Promise<IQueueEventConfig[]>,
    private readonly publisher: IQueueAdmissionPublisher,
    private readonly logger: IQueueAdmissionLogger,
    private readonly clock: IClock,
  ) {}

  public start(): void {
    if (this.timer) {
      return;
    }
    this.timer = setInterval(() => {
      void this.tick();
    }, QUEUE_ADMISSION_INTERVAL_MS);
  }

  public stop(): void {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  public async tick(): Promise<void> {
    if (this.isTicking) {
      return;
    }
    this.isTicking = true;
    try {
      const events = await this.listActiveQueueEvents();
      const now = this.clock.now();

      for (const eventConfig of events) {
        if (now.getTime() < eventConfig.salesOpenAt.getTime()) {
          continue;
        }
        await this.processEvent(eventConfig);
      }
    } catch (error: unknown) {
      this.logger.warn({ err: error }, 'QueueAdmissionWorker tick failed');
    } finally {
      this.isTicking = false;
    }
  }

  public async processEvent(eventConfig: IQueueEventConfig): Promise<void> {
    const { eventId, maxConcurrentBuyers } = eventConfig;
    const isOpened = await this.waitingRoomStore.isQueueOpened(eventId);

    if (!isOpened) {
      const acquired = await this.waitingRoomStore.acquireOpenLock(
        eventId,
        WAITING_ROOM_LOCK_TTL_SECONDS,
      );
      if (acquired) {
        const members = await this.waitingRoomStore.getWaitingRoomMembers(eventId);
        const shuffled = fisherYatesShuffle(members);
        const entries = shuffled.map((userId, index) => ({
          userId,
          score: index + 1,
        }));
        await this.waitingRoomStore.enqueueBatch(eventId, entries);
        await this.waitingRoomStore.clearWaitingRoomMembers(eventId);
        await this.waitingRoomStore.markQueueOpened(eventId, shuffled.length);

        for (const entry of entries) {
          await this.publisher.publishQueueUpdate(eventId, entry.userId, {
            eventId,
            userId: entry.userId,
            phase: QUEUE_PHASE.IN_QUEUE,
            position: entry.score,
            totalInQueue: shuffled.length,
            etaSeconds: Math.max(1, Math.ceil(entry.score / DEFAULT_ADMISSION_RATE_PER_SECOND)),
            queuePassToken: null,
            announcements: [],
          });
        }

        this.logger.info(
          { eventId, seededCount: shuffled.length },
          'Waiting room opened and shuffled into virtual queue',
        );
      }
    }

    const activeCount = await this.waitingRoomStore.getActiveBuyersCount(eventId);
    const availableSlots = Math.max(0, maxConcurrentBuyers - activeCount);
    const admitCount = Math.min(availableSlots, DEFAULT_ADMISSION_RATE_PER_SECOND);

    if (admitCount <= 0) {
      return;
    }

    const admittedUserIds = await this.waitingRoomStore.popNextFromQueue(eventId, admitCount);
    const remainingQueueSize = await this.waitingRoomStore.getQueueSize(eventId);

    for (const userId of admittedUserIds) {
      const token = randomUUID();
      await this.waitingRoomStore.addActiveBuyer(eventId, userId, QUEUE_PASS_TTL_SECONDS);
      await this.waitingRoomStore.issueQueuePass(eventId, userId, token, QUEUE_PASS_TTL_SECONDS);

      await this.publisher.publishQueueUpdate(eventId, userId, {
        eventId,
        userId,
        phase: QUEUE_PHASE.ADMITTED,
        position: 0,
        totalInQueue: remainingQueueSize,
        etaSeconds: 0,
        queuePassToken: token,
        announcements: [],
      });
    }
  }
}
