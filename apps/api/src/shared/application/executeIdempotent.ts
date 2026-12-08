import { createHash } from 'node:crypto';
import type { IIdempotencyStore } from '@/shared/application/IIdempotencyStore.js';
import { IdempotencyConflictError } from '@/shared/domain/errors/IdempotencyConflictError.js';

function sortKeysDeep(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(sortKeysDeep);
  }
  if (value !== null && typeof value === 'object') {
    const record = value as Record<string, unknown>;
    const sorted: Record<string, unknown> = {};
    for (const key of Object.keys(record).sort()) {
      sorted[key] = sortKeysDeep(record[key]);
    }
    return sorted;
  }
  return value;
}

export function hashIdempotencyPayload(payload: unknown): string {
  const serialized = JSON.stringify(sortKeysDeep(payload));
  return createHash('sha256').update(serialized).digest('hex');
}

export interface IExecuteIdempotentParams<TResult> {
  store: IIdempotencyStore;
  scope: string;
  idempotencyKey: string | null | undefined;
  payload: unknown;
  ttlSeconds?: number;
  work: () => Promise<TResult>;
}

export async function executeIdempotent<TResult>(
  params: IExecuteIdempotentParams<TResult>,
): Promise<TResult> {
  const normalizedKey = params.idempotencyKey?.trim();
  if (!normalizedKey) {
    return params.work();
  }

  const requestHash = hashIdempotencyPayload(params.payload);
  const acquired = await params.store.acquire<TResult>(params.scope, normalizedKey, requestHash);

  if (acquired.status === 'REPLAY') {
    return acquired.response;
  }
  if (acquired.status === 'CONFLICT_IN_PROGRESS') {
    throw new IdempotencyConflictError(
      'Esta operação já está em andamento para a Idempotency-Key informada.',
      { scope: params.scope },
    );
  }
  if (acquired.status === 'CONFLICT_PAYLOAD') {
    throw new IdempotencyConflictError(
      'A Idempotency-Key informada já foi utilizada com dados diferentes.',
      { scope: params.scope },
    );
  }

  try {
    const result = await params.work();
    await params.store.complete(
      params.scope,
      normalizedKey,
      requestHash,
      result,
      params.ttlSeconds,
    );
    return result;
  } catch (error: unknown) {
    await params.store.release(params.scope, normalizedKey);
    throw error;
  }
}
