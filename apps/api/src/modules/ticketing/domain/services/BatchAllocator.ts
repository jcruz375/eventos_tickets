import { BatchCapacityExceededError } from '@/modules/ticketing/domain/errors/BatchCapacityExceededError.js';

export type TBatchStatus = 'SCHEDULED' | 'ACTIVE' | 'SOLD_OUT' | 'CLOSED';

export interface IBatchAllocationCandidate {
  id: string;
  sectorId: string;
  name: string;
  sortOrder: number;
  priceCents: number;
  capacity: number;
  reservedCount: number;
  soldCount: number;
  status: TBatchStatus;
  startsAt: Date | null;
  endsAt: Date | null;
}

export interface IAllocatedBatchUnit {
  batchId: string;
  priceCents: number;
}

export interface IBatchMutationResult {
  id: string;
  reservedCount: number;
  soldCount: number;
  status: TBatchStatus;
}

function isBatchWithinWindow(batch: IBatchAllocationCandidate, now: Date): boolean {
  const nowMs = now.getTime();
  if (batch.startsAt && nowMs < batch.startsAt.getTime()) {
    return false;
  }
  if (batch.endsAt && nowMs > batch.endsAt.getTime()) {
    return false;
  }
  return true;
}

function remainingBatchCapacity(batch: IBatchAllocationCandidate): number {
  return Math.max(0, batch.capacity - batch.reservedCount - batch.soldCount);
}

export function allocateFromSectorBatches(
  sectorId: string,
  batches: readonly IBatchAllocationCandidate[],
  quantity: number,
  now: Date,
): { units: IAllocatedBatchUnit[]; updates: IBatchMutationResult[] } {
  const ordered = batches
    .filter((batch) => batch.sectorId === sectorId)
    .map((batch) => ({ ...batch }))
    .sort((a, b) => a.sortOrder - b.sortOrder);

  const units: IAllocatedBatchUnit[] = [];
  const touched = new Map<string, IBatchAllocationCandidate>();
  let remainingToAllocate = quantity;

  for (const batch of ordered) {
    if (remainingToAllocate === 0) {
      break;
    }
    if (batch.status === 'CLOSED' || batch.status === 'SOLD_OUT') {
      continue;
    }
    if (!isBatchWithinWindow(batch, now)) {
      continue;
    }

    const available = remainingBatchCapacity(batch);
    if (available <= 0) {
      continue;
    }

    // Rollover: a SCHEDULED batch with higher sortOrder becomes ACTIVE once earlier batches are full.
    if (batch.status === 'SCHEDULED') {
      batch.status = 'ACTIVE';
    }

    const take = Math.min(available, remainingToAllocate);
    batch.reservedCount += take;
    remainingToAllocate -= take;
    touched.set(batch.id, batch);

    for (let index = 0; index < take; index += 1) {
      units.push({
        batchId: batch.id,
        priceCents: batch.priceCents,
      });
    }
  }

  if (remainingToAllocate > 0) {
    throw new BatchCapacityExceededError(sectorId);
  }

  return {
    units,
    updates: Array.from(touched.values()).map((batch) => ({
      id: batch.id,
      reservedCount: batch.reservedCount,
      soldCount: batch.soldCount,
      status: batch.status,
    })),
  };
}

export function releaseToSectorBatches(
  sectorId: string,
  batches: readonly IBatchAllocationCandidate[],
  releaseByBatchId: ReadonlyMap<string, number>,
  now: Date,
): IBatchMutationResult[] {
  const ordered = batches
    .filter((batch) => batch.sectorId === sectorId)
    .map((batch) => ({ ...batch }))
    .sort((a, b) => a.sortOrder - b.sortOrder);

  const touchedIds = new Set<string>();

  for (const batch of ordered) {
    const releaseQty = releaseByBatchId.get(batch.id) ?? 0;
    if (releaseQty > 0) {
      batch.reservedCount = Math.max(0, batch.reservedCount - releaseQty);
      touchedIds.add(batch.id);
    }
  }

  let foundEarliestOpenBatch = false;
  for (const batch of ordered) {
    const hasUnsoldSlots = batch.soldCount < batch.capacity && isBatchWithinWindow(batch, now);
    if (!foundEarliestOpenBatch && hasUnsoldSlots && batch.status !== 'CLOSED') {
      foundEarliestOpenBatch = true;
      if (batch.status !== 'ACTIVE') {
        batch.status = 'ACTIVE';
        touchedIds.add(batch.id);
      }
      continue;
    }

    if (
      foundEarliestOpenBatch &&
      batch.status === 'ACTIVE' &&
      batch.reservedCount === 0 &&
      batch.soldCount === 0 &&
      (!batch.startsAt || batch.startsAt.getTime() > now.getTime())
    ) {
      batch.status = 'SCHEDULED';
      touchedIds.add(batch.id);
    }
  }

  return ordered
    .filter((batch) => touchedIds.has(batch.id))
    .map((batch) => ({
      id: batch.id,
      reservedCount: batch.reservedCount,
      soldCount: batch.soldCount,
      status: batch.status,
    }));
}

export function confirmSectorBatchesSale(
  sectorId: string,
  batches: readonly IBatchAllocationCandidate[],
  qtyByBatchId: ReadonlyMap<string, number>,
): IBatchMutationResult[] {
  const ordered = batches
    .filter((batch) => batch.sectorId === sectorId)
    .map((batch) => ({ ...batch }))
    .sort((a, b) => a.sortOrder - b.sortOrder);

  const updates: IBatchMutationResult[] = [];
  for (const batch of ordered) {
    const qty = qtyByBatchId.get(batch.id) ?? 0;
    if (qty <= 0) {
      continue;
    }
    batch.reservedCount = Math.max(0, batch.reservedCount - qty);
    batch.soldCount += qty;
    if (batch.soldCount >= batch.capacity) {
      batch.status = 'SOLD_OUT';
    }
    updates.push({
      id: batch.id,
      reservedCount: batch.reservedCount,
      soldCount: batch.soldCount,
      status: batch.status,
    });
  }
  return updates;
}

export function refundSectorBatchesSale(
  sectorId: string,
  batches: readonly IBatchAllocationCandidate[],
  qtyByBatchId: ReadonlyMap<string, number>,
  now: Date,
): IBatchMutationResult[] {
  const ordered = batches
    .filter((batch) => batch.sectorId === sectorId)
    .map((batch) => ({ ...batch }))
    .sort((a, b) => a.sortOrder - b.sortOrder);

  const updates: IBatchMutationResult[] = [];
  for (const batch of ordered) {
    const qty = qtyByBatchId.get(batch.id) ?? 0;
    if (qty <= 0) {
      continue;
    }
    batch.soldCount = Math.max(0, batch.soldCount - qty);
    if (
      batch.status === 'SOLD_OUT' &&
      batch.soldCount < batch.capacity &&
      isBatchWithinWindow(batch, now)
    ) {
      batch.status = 'ACTIVE';
    }
    updates.push({
      id: batch.id,
      reservedCount: batch.reservedCount,
      soldCount: batch.soldCount,
      status: batch.status,
    });
  }
  return updates;
}
