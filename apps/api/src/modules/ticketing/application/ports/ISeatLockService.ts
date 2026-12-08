export interface ISeatLockAcquireSuccess {
  acquired: true;
  lockedSeatIds: string[];
}

export interface ISeatLockAcquireFailure {
  acquired: false;
  failedSeatId: string;
}

export type TSeatLockAcquireResult = ISeatLockAcquireSuccess | ISeatLockAcquireFailure;

export interface ISeatLockService {
  acquireSeats(
    seatIds: readonly string[],
    ownerToken: string,
    ttlSeconds: number,
  ): Promise<TSeatLockAcquireResult>;
  releaseSeats(seatIds: readonly string[], ownerToken: string): Promise<void>;
}
