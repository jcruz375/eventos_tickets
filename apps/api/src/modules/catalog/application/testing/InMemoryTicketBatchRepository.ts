import type { TicketBatch } from '@/modules/catalog/domain/entities/TicketBatch.js';
import type { ITicketBatchRepository } from '@/modules/catalog/domain/repositories/ITicketBatchRepository.js';

export class InMemoryTicketBatchRepository implements ITicketBatchRepository {
  private readonly items = new Map<string, TicketBatch>();

  public async save(batch: TicketBatch): Promise<void> {
    this.items.set(batch.id, batch);
  }

  public async update(batch: TicketBatch): Promise<void> {
    this.items.set(batch.id, batch);
  }

  public async delete(batchId: string): Promise<void> {
    this.items.delete(batchId);
  }

  public async findById(id: string): Promise<TicketBatch | null> {
    return this.items.get(id) ?? null;
  }

  public async findBySectorId(sectorId: string): Promise<TicketBatch[]> {
    return Array.from(this.items.values())
      .filter((batch) => batch.sectorId === sectorId)
      .sort((a, b) => a.sortOrder - b.sortOrder);
  }

  public async findBySectorIds(sectorIds: readonly string[]): Promise<TicketBatch[]> {
    const idSet = new Set(sectorIds);
    return Array.from(this.items.values())
      .filter((batch) => idSet.has(batch.sectorId))
      .sort((a, b) => a.sortOrder - b.sortOrder);
  }

  public async findBySectorIdsForUpdate(sectorIds: readonly string[]): Promise<TicketBatch[]> {
    const idSet = new Set(sectorIds);
    return Array.from(this.items.values())
      .filter((batch) => idSet.has(batch.sectorId))
      .sort((a, b) => a.id.localeCompare(b.id));
  }

  public async findAllScheduledOrActive(): Promise<TicketBatch[]> {
    return Array.from(this.items.values())
      .filter((batch) => batch.status === 'SCHEDULED' || batch.status === 'ACTIVE')
      .sort((a, b) => {
        const sectorCmp = a.sectorId.localeCompare(b.sectorId);
        return sectorCmp !== 0 ? sectorCmp : a.sortOrder - b.sortOrder;
      });
  }
}
