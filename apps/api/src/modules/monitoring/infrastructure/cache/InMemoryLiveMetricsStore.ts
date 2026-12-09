import type {
  IEventLiveMetrics,
  ILiveMetricsStore,
} from '@/modules/monitoring/application/ports/ILiveMetricsStore.js';

interface IMutableMetrics {
  salesPerMinute: number;
  queueSize: number;
  reservedStockCount: number;
  totalCompleted: number;
  totalAbandoned: number;
}

export class InMemoryLiveMetricsStore implements ILiveMetricsStore {
  private readonly store = new Map<string, IMutableMetrics>();

  private getOrCreate(eventId: string): IMutableMetrics {
    let entry = this.store.get(eventId);
    if (!entry) {
      entry = {
        salesPerMinute: 0,
        queueSize: 0,
        reservedStockCount: 0,
        totalCompleted: 0,
        totalAbandoned: 0,
      };
      this.store.set(eventId, entry);
    }
    return entry;
  }

  public async incrementReservedStock(eventId: string, delta: number): Promise<void> {
    const entry = this.getOrCreate(eventId);
    entry.reservedStockCount = Math.max(0, entry.reservedStockCount + delta);
  }

  public async recordSale(eventId: string, count: number): Promise<void> {
    const entry = this.getOrCreate(eventId);
    entry.salesPerMinute += count;
    entry.totalCompleted += count;
  }

  public async recordAbandonment(eventId: string, count: number): Promise<void> {
    const entry = this.getOrCreate(eventId);
    entry.totalAbandoned += count;
  }

  public async setQueueSize(eventId: string, size: number): Promise<void> {
    const entry = this.getOrCreate(eventId);
    entry.queueSize = Math.max(0, size);
  }

  public async getMetrics(eventId: string): Promise<IEventLiveMetrics> {
    const entry = this.getOrCreate(eventId);
    const total = entry.totalCompleted + entry.totalAbandoned;
    const abandonmentRate = total > 0 ? Number((entry.totalAbandoned / total).toFixed(4)) : 0;

    return {
      eventId,
      salesPerMinute: entry.salesPerMinute,
      queueSize: entry.queueSize,
      reservedStockCount: entry.reservedStockCount,
      abandonmentRate,
      updatedAt: new Date().toISOString(),
    };
  }
}
