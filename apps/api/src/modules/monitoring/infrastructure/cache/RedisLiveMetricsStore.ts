import type { Redis } from 'ioredis';
import type {
  IEventLiveMetrics,
  ILiveMetricsStore,
} from '@/modules/monitoring/application/ports/ILiveMetricsStore.js';

export class RedisLiveMetricsStore implements ILiveMetricsStore {
  public constructor(private readonly redis: Redis) {}

  private key(eventId: string): string {
    return `metrics:event:${eventId}`;
  }

  public async incrementReservedStock(eventId: string, delta: number): Promise<void> {
    await this.redis.hincrby(this.key(eventId), 'reservedStockCount', delta);
  }

  public async recordSale(eventId: string, count: number): Promise<void> {
    await this.redis.hincrby(this.key(eventId), 'salesPerMinute', count);
    await this.redis.hincrby(this.key(eventId), 'totalCompleted', count);
  }

  public async recordAbandonment(eventId: string, count: number): Promise<void> {
    await this.redis.hincrby(this.key(eventId), 'totalAbandoned', count);
  }

  public async setQueueSize(eventId: string, size: number): Promise<void> {
    await this.redis.hset(this.key(eventId), 'queueSize', String(Math.max(0, size)));
  }

  public async getMetrics(eventId: string): Promise<IEventLiveMetrics> {
    const raw = await this.redis.hgetall(this.key(eventId));
    const salesPerMinute = Number.parseInt(raw.salesPerMinute ?? '0', 10) || 0;
    const queueSize = Number.parseInt(raw.queueSize ?? '0', 10) || 0;
    const reservedStockCount = Math.max(0, Number.parseInt(raw.reservedStockCount ?? '0', 10) || 0);
    const totalCompleted = Number.parseInt(raw.totalCompleted ?? '0', 10) || 0;
    const totalAbandoned = Number.parseInt(raw.totalAbandoned ?? '0', 10) || 0;
    const total = totalCompleted + totalAbandoned;
    const abandonmentRate = total > 0 ? Number((totalAbandoned / total).toFixed(4)) : 0;

    return {
      eventId,
      salesPerMinute,
      queueSize,
      reservedStockCount,
      abandonmentRate,
      updatedAt: new Date().toISOString(),
    };
  }
}
