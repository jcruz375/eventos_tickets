export interface IPubSub {
  publish<T>(channel: string, payload: T): Promise<void>;
  subscribe<T>(channel: string): AsyncIterable<T>;
  close(): Promise<void>;
}
