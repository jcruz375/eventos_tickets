import type {
  ISeatLockService,
  TSeatLockAcquireResult,
} from '@/modules/ticketing/application/ports/ISeatLockService.js';
import type { IClock } from '@/shared/application/IClock.js';
import { SystemClock } from '@/shared/infrastructure/clock/SystemClock.js';

interface ILockEntry {
  ownerToken: string;
  expiresAtMs: number;
}

export class InMemorySeatLockService implements ISeatLockService {
  private readonly locks = new Map<string, ILockEntry>();

  public constructor(private readonly clock: IClock = new SystemClock()) {}

  private purgeExpired(seatId: string, nowMs: number): void {
    const entry = this.locks.get(seatId);
    if (entry && entry.expiresAtMs <= nowMs) {
      this.locks.delete(seatId);
    }
  }

  public async acquireSeats(
    seatIds: readonly string[],
    ownerToken: string,
    ttlSeconds: number,
  ): Promise<TSeatLockAcquireResult> {
    const ordered = [...new Set(seatIds)].sort((a, b) => a.localeCompare(b));
    if (ordered.length === 0) {
      return { acquired: true, lockedSeatIds: [] };
    }

    const nowMs = this.clock.now().getTime();
    const acquired: string[] = [];

    for (const seatId of ordered) {
      this.purgeExpired(seatId, nowMs);
      if (this.locks.has(seatId)) {
        await this.releaseSeats(acquired, ownerToken);
        return { acquired: false, failedSeatId: seatId };
      }
      this.locks.set(seatId, {
        ownerToken,
        expiresAtMs: nowMs + ttlSeconds * 1000,
      });
      acquired.push(seatId);
    }

    return { acquired: true, lockedSeatIds: acquired };
  }

  public async releaseSeats(seatIds: readonly string[], ownerToken: string): Promise<void> {
    for (const seatId of seatIds) {
      const entry = this.locks.get(seatId);
      if (entry && entry.ownerToken === ownerToken) {
        this.locks.delete(seatId);
      }
    }
  }

  public isLocked(seatId: string): boolean {
    this.purgeExpired(seatId, this.clock.now().getTime());
    return this.locks.has(seatId);
  }
}
