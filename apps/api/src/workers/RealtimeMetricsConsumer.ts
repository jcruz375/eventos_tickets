import type { ILiveMetricsStore } from '@/modules/monitoring/application/ports/ILiveMetricsStore.js';
import type { IMessageBroker } from '@/shared/infrastructure/messaging/IMessageBroker.js';
import { QUEUES, ROUTING_KEYS } from '@/shared/infrastructure/messaging/topology.js';
import type { IPubSub } from '@/shared/infrastructure/pubsub/IPubSub.js';

export interface IRealtimeMetricsLogger {
  info(data: Record<string, unknown>, message: string): void;
  warn(data: Record<string, unknown>, message: string): void;
}

export class RealtimeMetricsConsumer {
  public constructor(
    private readonly messageBroker: IMessageBroker,
    private readonly metricsStore: ILiveMetricsStore,
    private readonly pubSub: IPubSub,
    private readonly logger: IRealtimeMetricsLogger,
    private readonly onBuyerCompleted?: (eventId: string, buyerId: string) => Promise<void>,
  ) {}

  public async register(): Promise<void> {
    await this.messageBroker.consume(QUEUES.METRICS_REALTIME, async (message) => {
      await this.handleEvent(message.routingKey, message.payload);
    });
  }

  public async handleEvent(routingKey: string, payload: Record<string, unknown>): Promise<void> {
    const eventId = typeof payload.eventId === 'string' ? payload.eventId : null;
    if (!eventId) {
      return;
    }

    const quantity =
      typeof payload.quantity === 'number' && payload.quantity > 0 ? payload.quantity : 1;

    switch (routingKey) {
      case ROUTING_KEYS.RESERVATION_CREATED:
        await this.metricsStore.incrementReservedStock(eventId, quantity);
        break;
      case ROUTING_KEYS.RESERVATION_EXPIRED:
      case ROUTING_KEYS.RESERVATION_CANCELLED:
        await this.metricsStore.incrementReservedStock(eventId, -quantity);
        await this.metricsStore.recordAbandonment(eventId, 1);
        break;
      case ROUTING_KEYS.TICKET_ISSUED: {
        await this.metricsStore.incrementReservedStock(eventId, -quantity);
        await this.metricsStore.recordSale(eventId, quantity);
        const buyerId =
          typeof payload.buyerId === 'string'
            ? payload.buyerId
            : typeof payload.ownerId === 'string'
              ? payload.ownerId
              : null;
        if (buyerId && this.onBuyerCompleted) {
          await this.onBuyerCompleted(eventId, buyerId);
        }
        break;
      }
      case ROUTING_KEYS.ORDER_REFUNDED:
        await this.metricsStore.recordAbandonment(eventId, 1);
        break;
      case ROUTING_KEYS.CHECKIN_CONFLICT:
        await this.pubSub.publish(`checkin:conflict:${eventId}`, payload);
        return;
      default:
        this.logger.warn(
          { routingKey, eventId },
          'Unhandled routingKey in RealtimeMetricsConsumer',
        );
        return;
    }

    const snapshot = await this.metricsStore.getMetrics(eventId);
    await this.pubSub.publish(`metrics:live:${eventId}`, snapshot);
  }
}
