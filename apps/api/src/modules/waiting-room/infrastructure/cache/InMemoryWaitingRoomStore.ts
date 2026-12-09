import type { IWaitingRoomStore } from '@/modules/waiting-room/application/ports/IWaitingRoomStore.js';

export class InMemoryWaitingRoomStore implements IWaitingRoomStore {
  private readonly members = new Map<string, Set<string>>();
  private readonly openLocks = new Set<string>();
  private readonly openedEvents = new Map<string, number>();
  private readonly queues = new Map<string, Map<string, number>>();
  private readonly activeBuyers = new Map<string, Map<string, number>>();
  private readonly passes = new Map<string, { token: string; expiresAt: number }>();

  public async addWaitingRoomMember(eventId: string, userId: string): Promise<void> {
    let set = this.members.get(eventId);
    if (!set) {
      set = new Set<string>();
      this.members.set(eventId, set);
    }
    set.add(userId);
  }

  public async isWaitingRoomMember(eventId: string, userId: string): Promise<boolean> {
    return this.members.get(eventId)?.has(userId) ?? false;
  }

  public async getWaitingRoomMembers(eventId: string): Promise<string[]> {
    return Array.from(this.members.get(eventId) ?? []);
  }

  public async clearWaitingRoomMembers(eventId: string): Promise<void> {
    this.members.delete(eventId);
  }

  public async acquireOpenLock(eventId: string): Promise<boolean> {
    if (this.openLocks.has(eventId)) {
      return false;
    }
    this.openLocks.add(eventId);
    return true;
  }

  public async markQueueOpened(eventId: string, totalSeeded: number): Promise<void> {
    this.openedEvents.set(eventId, totalSeeded);
  }

  public async isQueueOpened(eventId: string): Promise<boolean> {
    return this.openedEvents.has(eventId);
  }

  public async getSeededCount(eventId: string): Promise<number> {
    return this.openedEvents.get(eventId) ?? 0;
  }

  public async enqueueBatch(
    eventId: string,
    entries: Array<{ userId: string; score: number }>,
  ): Promise<void> {
    let queue = this.queues.get(eventId);
    if (!queue) {
      queue = new Map<string, number>();
      this.queues.set(eventId, queue);
    }
    for (const entry of entries) {
      queue.set(entry.userId, entry.score);
    }
  }

  public async enqueueLatecomer(eventId: string, userId: string, score: number): Promise<number> {
    let queue = this.queues.get(eventId);
    if (!queue) {
      queue = new Map<string, number>();
      this.queues.set(eventId, queue);
    }
    if (!queue.has(userId)) {
      queue.set(userId, score);
    }
    return (await this.getQueuePosition(eventId, userId)) ?? 0;
  }

  public async getQueuePosition(eventId: string, userId: string): Promise<number | null> {
    const queue = this.queues.get(eventId);
    if (!queue || !queue.has(userId)) {
      return null;
    }
    const sorted = Array.from(queue.entries()).sort((a, b) => a[1] - b[1]);
    const idx = sorted.findIndex(([id]) => id === userId);
    return idx === -1 ? null : idx + 1;
  }

  public async getQueueSize(eventId: string): Promise<number> {
    return this.queues.get(eventId)?.size ?? 0;
  }

  public async popNextFromQueue(eventId: string, count: number): Promise<string[]> {
    const queue = this.queues.get(eventId);
    if (!queue || count <= 0) {
      return [];
    }
    const sorted = Array.from(queue.entries()).sort((a, b) => a[1] - b[1]);
    const popped = sorted.slice(0, count).map(([userId]) => userId);
    for (const userId of popped) {
      queue.delete(userId);
    }
    return popped;
  }

  public async addActiveBuyer(eventId: string, userId: string, ttlSeconds: number): Promise<void> {
    let map = this.activeBuyers.get(eventId);
    if (!map) {
      map = new Map<string, number>();
      this.activeBuyers.set(eventId, map);
    }
    map.set(userId, Date.now() + ttlSeconds * 1000);
  }

  public async getActiveBuyersCount(eventId: string): Promise<number> {
    const map = this.activeBuyers.get(eventId);
    if (!map) {
      return 0;
    }
    const now = Date.now();
    for (const [userId, expiresAt] of map.entries()) {
      if (expiresAt <= now) {
        map.delete(userId);
      }
    }
    return map.size;
  }

  public async removeActiveBuyer(eventId: string, userId: string): Promise<void> {
    this.activeBuyers.get(eventId)?.delete(userId);
  }

  public async issueQueuePass(
    eventId: string,
    userId: string,
    token: string,
    ttlSeconds: number,
  ): Promise<void> {
    this.passes.set(`${eventId}:${userId}`, {
      token,
      expiresAt: Date.now() + ttlSeconds * 1000,
    });
  }

  public async getQueuePass(eventId: string, userId: string): Promise<string | null> {
    const entry = this.passes.get(`${eventId}:${userId}`);
    if (!entry) {
      return null;
    }
    if (entry.expiresAt <= Date.now()) {
      this.passes.delete(`${eventId}:${userId}`);
      return null;
    }
    return entry.token;
  }

  public async validateQueuePass(eventId: string, userId: string, token: string): Promise<boolean> {
    const stored = await this.getQueuePass(eventId, userId);
    return stored !== null && stored === token;
  }

  public async revokeQueuePass(eventId: string, userId: string): Promise<void> {
    this.passes.delete(`${eventId}:${userId}`);
  }
}
