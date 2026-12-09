import type { IPubSub } from '@/shared/infrastructure/pubsub/IPubSub.js';

export interface ISeatAvailabilityUpdate {
  seatId: string;
  status: string;
}

export interface ISeatAvailabilityBatchPayload {
  eventId: string;
  sectorId: string;
  updates: ISeatAvailabilityUpdate[];
  updatedAt: string;
}

export class SeatAvailabilityBatcher {
  private readonly pending = new Map<string, Map<string, string>>();
  private readonly timers = new Map<string, NodeJS.Timeout>();

  public constructor(
    private readonly pubSub: IPubSub,
    private readonly windowMs = 1000,
  ) {}

  public enqueue(eventId: string, sectorId: string, updates: ISeatAvailabilityUpdate[]): void {
    const key = `${eventId}:${sectorId}`;
    let map = this.pending.get(key);
    if (!map) {
      map = new Map<string, string>();
      this.pending.set(key, map);
    }

    for (const update of updates) {
      map.set(update.seatId, update.status);
    }

    if (!this.timers.has(key)) {
      const timer = setTimeout(() => {
        void this.flushKey(eventId, sectorId, key);
      }, this.windowMs);
      this.timers.set(key, timer);
    }
  }

  public async flushKey(eventId: string, sectorId: string, key: string): Promise<void> {
    const timer = this.timers.get(key);
    if (timer) {
      clearTimeout(timer);
      this.timers.delete(key);
    }

    const map = this.pending.get(key);
    if (!map || map.size === 0) {
      this.pending.delete(key);
      return;
    }

    const updates: ISeatAvailabilityUpdate[] = Array.from(map.entries()).map(
      ([seatId, status]) => ({ seatId, status }),
    );
    this.pending.delete(key);

    const payload: ISeatAvailabilityBatchPayload = {
      eventId,
      sectorId,
      updates,
      updatedAt: new Date().toISOString(),
    };

    await this.pubSub.publish(`seat:availability:${eventId}:${sectorId}`, payload);
  }

  public dispose(): void {
    for (const timer of this.timers.values()) {
      clearTimeout(timer);
    }
    this.timers.clear();
    this.pending.clear();
  }
}
