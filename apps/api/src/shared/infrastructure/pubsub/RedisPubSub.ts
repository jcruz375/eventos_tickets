import type { Redis } from 'ioredis';
import type { IPubSub } from '@/shared/infrastructure/pubsub/IPubSub.js';

type TMessageHandler = (message: string) => void;

export class RedisPubSub implements IPubSub {
  private readonly handlers = new Map<string, Set<TMessageHandler>>();
  private isListenerAttached = false;

  public constructor(
    private readonly publisher: Redis,
    private readonly subscriber: Redis,
  ) {}

  private ensureListener(): void {
    if (this.isListenerAttached) {
      return;
    }
    this.isListenerAttached = true;
    this.subscriber.on('message', (channel: string, message: string) => {
      const channelHandlers = this.handlers.get(channel);
      if (!channelHandlers) {
        return;
      }
      for (const handler of channelHandlers) {
        handler(message);
      }
    });
  }

  public async publish<T>(channel: string, payload: T): Promise<void> {
    await this.publisher.publish(channel, JSON.stringify(payload));
  }

  public subscribe<T>(channel: string): AsyncIterable<T> {
    this.ensureListener();

    const queue: T[] = [];
    let resolveNext: ((value: IteratorResult<T>) => void) | null = null;
    let isClosed = false;

    const handler: TMessageHandler = (raw) => {
      try {
        const parsed = JSON.parse(raw) as T;
        if (resolveNext) {
          const resolve = resolveNext;
          resolveNext = null;
          resolve({ value: parsed, done: false });
        } else {
          queue.push(parsed);
        }
      } catch {
        // Ignore malformed JSON payloads
      }
    };

    let channelHandlers = this.handlers.get(channel);
    if (!channelHandlers) {
      channelHandlers = new Set();
      this.handlers.set(channel, channelHandlers);
      void this.subscriber.subscribe(channel);
    }
    channelHandlers.add(handler);

    const cleanup = async (): Promise<void> => {
      if (isClosed) {
        return;
      }
      isClosed = true;
      const set = this.handlers.get(channel);
      if (set) {
        set.delete(handler);
        if (set.size === 0) {
          this.handlers.delete(channel);
          await this.subscriber.unsubscribe(channel);
        }
      }
      if (resolveNext) {
        const resolve = resolveNext;
        resolveNext = null;
        resolve({ value: undefined as unknown as T, done: true });
      }
    };

    return {
      [Symbol.asyncIterator](): AsyncIterator<T> {
        return {
          next: (): Promise<IteratorResult<T>> => {
            if (isClosed) {
              return Promise.resolve({ value: undefined as unknown as T, done: true });
            }
            if (queue.length > 0) {
              const value = queue.shift() as T;
              return Promise.resolve({ value, done: false });
            }
            return new Promise<IteratorResult<T>>((resolve) => {
              resolveNext = resolve;
            });
          },
          return: async (): Promise<IteratorResult<T>> => {
            await cleanup();
            return { value: undefined as unknown as T, done: true };
          },
        };
      },
    };
  }

  public async close(): Promise<void> {
    this.handlers.clear();
    await Promise.all([this.subscriber.quit(), this.publisher.quit()]);
  }
}
