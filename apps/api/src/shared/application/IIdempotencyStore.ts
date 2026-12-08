export type TIdempotencyAcquireResult<TResult> =
  | { status: 'ACQUIRED' }
  | { status: 'REPLAY'; response: TResult }
  | { status: 'CONFLICT_IN_PROGRESS' }
  | { status: 'CONFLICT_PAYLOAD' };

export interface IIdempotencyStore {
  acquire<TResult>(
    scope: string,
    key: string,
    requestHash: string,
  ): Promise<TIdempotencyAcquireResult<TResult>>;
  complete<TResult>(
    scope: string,
    key: string,
    requestHash: string,
    response: TResult,
    ttlSeconds?: number,
  ): Promise<void>;
  release(scope: string, key: string): Promise<void>;
}
