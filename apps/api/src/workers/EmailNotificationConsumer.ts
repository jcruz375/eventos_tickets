import type { ILogger } from '@/shared/application/ILogger.js';
import type { IEmailMessage, IEmailSender } from '@/shared/infrastructure/email/IEmailSender.js';
import {
  renderOrderRefundedEmail,
  renderTicketIssuedEmail,
  renderTicketTransferredEmail,
} from '@/shared/infrastructure/email/emailTemplates.js';
import type {
  IConsumedMessage,
  IMessageBroker,
} from '@/shared/infrastructure/messaging/IMessageBroker.js';
import { EXCHANGES, QUEUES, ROUTING_KEYS } from '@/shared/infrastructure/messaging/topology.js';

export interface IEmailNotificationConsumerOptions {
  maxRetries?: number;
}

export class EmailNotificationConsumer {
  private readonly maxRetries: number;

  public constructor(
    private readonly messageBroker: IMessageBroker,
    private readonly emailSender: IEmailSender,
    private readonly logger: ILogger,
    options: IEmailNotificationConsumerOptions = {},
  ) {
    this.maxRetries = options.maxRetries ?? 3;
  }

  public async register(): Promise<void> {
    await this.messageBroker.consume(QUEUES.NOTIFICATIONS_EMAIL, async (message) => {
      await this.handleMessage(message);
    });
  }

  public async handleMessage(message: IConsumedMessage): Promise<void> {
    let email: IEmailMessage | null = null;

    if (message.routingKey === ROUTING_KEYS.TICKET_ISSUED) {
      email = renderTicketIssuedEmail(message.payload);
    } else if (message.routingKey === ROUTING_KEYS.ORDER_REFUNDED) {
      email = renderOrderRefundedEmail(message.payload);
    } else if (message.routingKey === ROUTING_KEYS.TICKET_TRANSFERRED) {
      email = renderTicketTransferredEmail(message.payload);
    }

    if (!email || !email.to.includes('@')) {
      this.logger.warn(
        { messageId: message.messageId, routingKey: message.routingKey },
        'Invalid email notification payload; sending to DLQ',
      );
      message.nack(false);
      return;
    }

    try {
      await this.emailSender.send(email);
      this.logger.info(
        { routingKey: message.routingKey, orderId: message.payload.orderId },
        'Transactional email delivered',
      );
      message.ack();
    } catch (error: unknown) {
      const retryCount = Number(message.headers['x-retry-count'] ?? 0);
      if (retryCount < this.maxRetries) {
        this.logger.warn(
          { err: error, routingKey: message.routingKey, retryCount },
          'EmailNotificationConsumer failed; republishing retry',
        );
        await this.messageBroker.publish({
          exchange: EXCHANGES.EVENTS_TOPIC,
          routingKey: message.routingKey,
          messageId: message.messageId ?? `email:retry:${retryCount + 1}`,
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
        { err: error, routingKey: message.routingKey, retryCount },
        'EmailNotificationConsumer exhausted retries; routing to DLQ',
      );
      message.nack(false);
    }
  }
}
