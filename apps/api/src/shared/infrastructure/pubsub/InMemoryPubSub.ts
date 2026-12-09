import type { IPubSub } from '@/shared/infrastructure/pubsub/IPubSub.js';

type TListener<T> = (payload: T) => void;

export class InMemoryPubSub implements IPubSub {
  private readonly channels = new Map<string, Set<TListener<unknown>>>();

  public async publish<T>(channel: string, payload: T): Promise<void> {
    const listeners = this.channels.get(channel);
    if (!listeners) {
      return;
    }
    for (const listener of listeners) {
      listener(payload);
    }
  }

  public subscribe<T>(channel: string): AsyncIterable<T> {
    const queue: T[] = [];
    let resolveNext: ((value: IteratorResult<T>) => void) | null = null;
    let isClosed = false;

    const listener: TListener<unknown> = (raw) => {
      const payload = raw as T;
      if (resolveNext) {
        const resolve = resolveNext;
        resolveNext = null;
        resolve({ value: payload, done: false });
      } else {
        queue.push(payload);
      }
    };

    let listeners = this.channels.get(channel);
    if (!listeners) {
      listeners = new Set();
      this.channels.set(channel, listeners);
    }
    listeners.add(listener);

    const cleanup = (): void => {
      isClosed = true;
      listeners?.delete(listener);
      if (listeners && listeners.size === 0) {
        this.channels.delete(channel);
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
          return: (): Promise<IteratorResult<T>> => {
            cleanup();
            return Promise.resolve({ value: undefined as unknown as T, done: true });
          },
        };
      },
    };
  }

  public async close(): Promise<void> {
    this.channels.clear();
  }
}
