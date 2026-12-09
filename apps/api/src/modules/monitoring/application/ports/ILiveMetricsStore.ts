export interface IEventLiveMetrics {
  eventId: string;
  salesPerMinute: number;
  queueSize: number;
  reservedStockCount: number;
  abandonmentRate: number;
  updatedAt: string;
}

export interface ILiveMetricsStore {
  incrementReservedStock(eventId: string, delta: number): Promise<void>;
  recordSale(eventId: string, count: number): Promise<void>;
  recordAbandonment(eventId: string, count: number): Promise<void>;
  setQueueSize(eventId: string, size: number): Promise<void>;
  getMetrics(eventId: string): Promise<IEventLiveMetrics>;
}
