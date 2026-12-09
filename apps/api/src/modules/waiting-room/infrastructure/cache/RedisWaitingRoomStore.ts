import type { Redis } from 'ioredis';
import type { IWaitingRoomStore } from '@/modules/waiting-room/application/ports/IWaitingRoomStore.js';

export class RedisWaitingRoomStore implements IWaitingRoomStore {
  public constructor(private readonly redis: Redis) {}

  private membersKey(eventId: string): string {
    return `wr:${eventId}:members`;
  }

  private openLockKey(eventId: string): string {
    return `lock:wr:open:${eventId}`;
  }

  private openedMetaKey(eventId: string): string {
    return `wr:${eventId}:opened`;
  }

  private queueKey(eventId: string): string {
    return `vq:${eventId}:queue`;
  }

  private activeBuyersKey(eventId: string): string {
    return `vq:${eventId}:active`;
  }

  private queuePassKey(eventId: string, userId: string): string {
    return `vq:${eventId}:pass:${userId}`;
  }

  public async addWaitingRoomMember(eventId: string, userId: string): Promise<void> {
    await this.redis.sadd(this.membersKey(eventId), userId);
  }

  public async isWaitingRoomMember(eventId: string, userId: string): Promise<boolean> {
    const result = await this.redis.sismember(this.membersKey(eventId), userId);
    return result === 1;
  }

  public async getWaitingRoomMembers(eventId: string): Promise<string[]> {
    return this.redis.smembers(this.membersKey(eventId));
  }

  public async clearWaitingRoomMembers(eventId: string): Promise<void> {
    await this.redis.del(this.membersKey(eventId));
  }

  public async acquireOpenLock(eventId: string, ttlSeconds: number): Promise<boolean> {
    const result = await this.redis.set(this.openLockKey(eventId), '1', 'EX', ttlSeconds, 'NX');
    return result === 'OK';
  }

  public async markQueueOpened(eventId: string, totalSeeded: number): Promise<void> {
    await this.redis.set(this.openedMetaKey(eventId), String(totalSeeded));
  }

  public async isQueueOpened(eventId: string): Promise<boolean> {
    const exists = await this.redis.exists(this.openedMetaKey(eventId));
    return exists === 1;
  }

  public async getSeededCount(eventId: string): Promise<number> {
    const raw = await this.redis.get(this.openedMetaKey(eventId));
    if (!raw) {
      return 0;
    }
    const parsed = Number.parseInt(raw, 10);
    return Number.isNaN(parsed) ? 0 : parsed;
  }

  public async enqueueBatch(
    eventId: string,
    entries: Array<{ userId: string; score: number }>,
  ): Promise<void> {
    if (entries.length === 0) {
      return;
    }
    const args: Array<string | number> = [];
    for (const entry of entries) {
      args.push(entry.score, entry.userId);
    }
    await this.redis.zadd(this.queueKey(eventId), ...args);
  }

  public async enqueueLatecomer(eventId: string, userId: string, score: number): Promise<number> {
    await this.redis.zadd(this.queueKey(eventId), 'NX', score, userId);
    const rank = await this.redis.zrank(this.queueKey(eventId), userId);
    return rank === null ? 0 : rank + 1;
  }

  public async getQueuePosition(eventId: string, userId: string): Promise<number | null> {
    const rank = await this.redis.zrank(this.queueKey(eventId), userId);
    return rank === null ? null : rank + 1;
  }

  public async getQueueSize(eventId: string): Promise<number> {
    return this.redis.zcard(this.queueKey(eventId));
  }

  public async popNextFromQueue(eventId: string, count: number): Promise<string[]> {
    if (count <= 0) {
      return [];
    }
    const popped = await this.redis.zpopmin(this.queueKey(eventId), count);
    const userIds: string[] = [];
    for (let i = 0; i < popped.length; i += 2) {
      const userId = popped[i];
      if (userId) {
        userIds.push(userId);
      }
    }
    return userIds;
  }

  public async addActiveBuyer(eventId: string, userId: string, ttlSeconds: number): Promise<void> {
    const expiresAt = Date.now() + ttlSeconds * 1000;
    await this.redis.zadd(this.activeBuyersKey(eventId), expiresAt, userId);
  }

  public async getActiveBuyersCount(eventId: string): Promise<number> {
    const now = Date.now();
    await this.redis.zremrangebyscore(this.activeBuyersKey(eventId), '-inf', now);
    return this.redis.zcard(this.activeBuyersKey(eventId));
  }

  public async removeActiveBuyer(eventId: string, userId: string): Promise<void> {
    await this.redis.zrem(this.activeBuyersKey(eventId), userId);
  }

  public async issueQueuePass(
    eventId: string,
    userId: string,
    token: string,
    ttlSeconds: number,
  ): Promise<void> {
    await this.redis.set(this.queuePassKey(eventId, userId), token, 'EX', ttlSeconds);
  }

  public async getQueuePass(eventId: string, userId: string): Promise<string | null> {
    return this.redis.get(this.queuePassKey(eventId, userId));
  }

  public async validateQueuePass(eventId: string, userId: string, token: string): Promise<boolean> {
    const stored = await this.redis.get(this.queuePassKey(eventId, userId));
    return stored !== null && stored === token;
  }

  public async revokeQueuePass(eventId: string, userId: string): Promise<void> {
    await this.redis.del(this.queuePassKey(eventId, userId));
  }
}
