export interface IPublishMessageInput {
  exchange: string;
  routingKey: string;
  messageId: string;
  payload: Record<string, unknown>;
  headers?: Record<string, unknown>;
  expirationMs?: number;
}

export interface IConsumedMessage {
  messageId: string | null;
  routingKey: string;
  payload: Record<string, unknown>;
  headers: Record<string, unknown>;
  ack(): void;
  nack(requeue?: boolean): void;
}

export type TMessageHandler = (message: IConsumedMessage) => Promise<void>;

export interface IMessageBroker {
  connect(): Promise<void>;
  publish(input: IPublishMessageInput): Promise<void>;
  consume(queue: string, handler: TMessageHandler): Promise<void>;
  close(): Promise<void>;
}
