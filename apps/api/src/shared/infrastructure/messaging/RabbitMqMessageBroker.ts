import type {
  IConsumedMessage,
  IMessageBroker,
  IPublishMessageInput,
  TMessageHandler,
} from '@/shared/infrastructure/messaging/IMessageBroker.js';
import {
  assertRabbitMqTopology,
  type IAmqpTopologyChannel,
} from '@/shared/infrastructure/messaging/topology.js';

interface IAmqpRawMessage {
  content: Buffer;
  fields: { routingKey: string };
  properties: {
    messageId?: string;
    headers?: Record<string, unknown>;
  };
}

interface IAmqpChannel extends IAmqpTopologyChannel {
  prefetch(count: number): Promise<unknown>;
  publish(
    exchange: string,
    routingKey: string,
    content: Buffer,
    options?: {
      persistent?: boolean;
      messageId?: string;
      headers?: Record<string, unknown>;
      expiration?: string;
      contentType?: string;
    },
  ): boolean;
  consume(
    queue: string,
    onMessage: (msg: IAmqpRawMessage | null) => void,
    options?: { noAck?: boolean },
  ): Promise<unknown>;
  ack(message: IAmqpRawMessage): void;
  nack(message: IAmqpRawMessage, allUpTo?: boolean, requeue?: boolean): void;
  close(): Promise<void>;
}

interface IAmqpConnection {
  createConfirmChannel(): Promise<IAmqpChannel>;
  close(): Promise<void>;
}

interface IAmqpLibModule {
  connect(url: string): Promise<IAmqpConnection>;
}

const AMQPLIB_PACKAGE = 'amqplib';

function isAmqpLibModule(value: unknown): value is IAmqpLibModule {
  return (
    typeof value === 'object' &&
    value !== null &&
    'connect' in value &&
    typeof (value as { connect: unknown }).connect === 'function'
  );
}

export class RabbitMqMessageBroker implements IMessageBroker {
  private connection: IAmqpConnection | null = null;
  private channel: IAmqpChannel | null = null;

  public constructor(private readonly rabbitmqUrl: string) {}

  public async connect(): Promise<void> {
    if (this.channel) {
      return;
    }
    const loaded: unknown = await import(AMQPLIB_PACKAGE);
    const candidate =
      typeof loaded === 'object' && loaded !== null && 'default' in loaded
        ? (loaded as { default: unknown }).default
        : loaded;

    if (!isAmqpLibModule(candidate)) {
      throw new Error(
        'Pacote "amqplib" inválido ou não instalado. Execute: pnpm --filter @eventos/api add amqplib',
      );
    }

    const connection = await candidate.connect(this.rabbitmqUrl);
    const channel = await connection.createConfirmChannel();
    await channel.prefetch(10);
    await assertRabbitMqTopology(channel);

    this.connection = connection;
    this.channel = channel;
  }

  public async publish(input: IPublishMessageInput): Promise<void> {
    if (!this.channel) {
      throw new Error('RabbitMqMessageBroker não conectado.');
    }

    const body = Buffer.from(JSON.stringify(input.payload), 'utf-8');
    const published = this.channel.publish(input.exchange, input.routingKey, body, {
      persistent: true,
      contentType: 'application/json',
      messageId: input.messageId,
      headers: input.headers,
      ...(input.expirationMs !== undefined ? { expiration: String(input.expirationMs) } : {}),
    });

    if (!published) {
      await new Promise<void>((resolve) => {
        setTimeout(resolve, 10);
      });
    }
  }

  public async consume(queue: string, handler: TMessageHandler): Promise<void> {
    if (!this.channel) {
      throw new Error('RabbitMqMessageBroker não conectado.');
    }
    const activeChannel = this.channel;

    await activeChannel.consume(
      queue,
      (rawMsg) => {
        if (!rawMsg) {
          return;
        }
        const parsedPayload = JSON.parse(rawMsg.content.toString('utf-8')) as Record<
          string,
          unknown
        >;
        const message: IConsumedMessage = {
          messageId: rawMsg.properties.messageId ?? null,
          routingKey: rawMsg.fields.routingKey,
          payload: parsedPayload,
          headers: rawMsg.properties.headers ?? {},
          ack: () => {
            activeChannel.ack(rawMsg);
          },
          nack: (requeue = false) => {
            activeChannel.nack(rawMsg, false, requeue);
          },
        };

        void handler(message).catch(() => {
          activeChannel.nack(rawMsg, false, false);
        });
      },
      { noAck: false },
    );
  }

  public async close(): Promise<void> {
    if (this.channel) {
      await this.channel.close();
      this.channel = null;
    }
    if (this.connection) {
      await this.connection.close();
      this.connection = null;
    }
  }
}
