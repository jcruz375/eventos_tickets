import type { ReleaseExpiredReservationUseCase } from '@/modules/ticketing/application/use-cases/ReleaseExpiredReservationUseCase.js';
import type { ILogger } from '@/shared/application/ILogger.js';
import type {
  IConsumedMessage,
  IMessageBroker,
} from '@/shared/infrastructure/messaging/IMessageBroker.js';
import { EXCHANGES, QUEUES, ROUTING_KEYS } from '@/shared/infrastructure/messaging/topology.js';

export interface IReservationExpireConsumerOptions {
  maxRetries?: number;
}

export class ReservationExpireConsumer {
  private readonly maxRetries: number;

  public constructor(
    private readonly messageBroker: IMessageBroker,
    private readonly releaseExpiredReservation: ReleaseExpiredReservationUseCase,
    private readonly logger: ILogger,
    options: IReservationExpireConsumerOptions = {},
  ) {
    this.maxRetries = options.maxRetries ?? 3;
  }

  public async register(): Promise<void> {
    await this.messageBroker.consume(QUEUES.RESERVATIONS_EXPIRE, async (message) => {
      await this.handleMessage(message);
    });
  }

  public async handleMessage(message: IConsumedMessage): Promise<void> {
    const orderId = message.payload.orderId;
    if (typeof orderId !== 'string' || orderId.length === 0) {
      this.logger.warn(
        { messageId: message.messageId },
        'Invalid reservation.expire_check payload; sending to DLQ',
      );
      message.nack(false);
      return;
    }

    try {
      const result = await this.releaseExpiredReservation.execute({ orderId });
      if (result.released) {
        this.logger.info({ orderId, status: result.status }, 'Reservation expired via queue');
      }
      message.ack();
    } catch (error: unknown) {
      const retryCount = Number(message.headers['x-retry-count'] ?? 0);
      if (retryCount < this.maxRetries) {
        this.logger.warn(
          { err: error, orderId, retryCount },
          'ReservationExpireConsumer failed; republishing retry',
        );
        await this.messageBroker.publish({
          exchange: EXCHANGES.EVENTS_TOPIC,
          routingKey: ROUTING_KEYS.RESERVATION_EXPIRE_CHECK,
          messageId: message.messageId ?? `${orderId}:retry:${retryCount + 1}`,
          payload: message.payload,
          headers: {
            ...message.headers,
            'x-retry-count': retryCount + 1,
          },
        });
        message.ack();
        return;
      }

      this.logger.warn(
        { err: error, orderId, retryCount },
        'ReservationExpireConsumer exhausted retries; routing to DLQ',
      );
      message.nack(false);
    }
  }
}
