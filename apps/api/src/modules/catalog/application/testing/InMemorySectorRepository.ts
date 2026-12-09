import type { Sector } from '@/modules/catalog/domain/entities/Sector.js';
import type { ISectorRepository } from '@/modules/catalog/domain/repositories/ISectorRepository.js';

export class InMemorySectorRepository implements ISectorRepository {
  private readonly items = new Map<string, Sector>();

  public async save(sector: Sector): Promise<void> {
    this.items.set(sector.id, sector);
  }

  public async update(sector: Sector): Promise<void> {
    this.items.set(sector.id, sector);
  }

  public async delete(sectorId: string): Promise<void> {
    this.items.delete(sectorId);
  }

  public async findById(id: string): Promise<Sector | null> {
    return this.items.get(id) ?? null;
  }

  public async findByIds(ids: readonly string[]): Promise<Sector[]> {
    const idSet = new Set(ids);
    return Array.from(this.items.values()).filter((sector) => idSet.has(sector.id));
  }

  public async findByEventId(eventId: string): Promise<Sector[]> {
    return Array.from(this.items.values())
      .filter((sector) => sector.eventId === eventId)
      .sort((a, b) => a.name.localeCompare(b.name));
  }

  public async findByEventIds(eventIds: readonly string[]): Promise<Sector[]> {
    const idSet = new Set(eventIds);
    return Array.from(this.items.values())
      .filter((sector) => idSet.has(sector.eventId))
      .sort((a, b) => a.name.localeCompare(b.name));
  }

  public async findByIdsForUpdate(sectorIds: readonly string[]): Promise<Sector[]> {
    const idSet = new Set(sectorIds);
    return Array.from(this.items.values())
      .filter((sector) => idSet.has(sector.id))
      .sort((a, b) => a.id.localeCompare(b.id));
  }

  public async findByEventIdAndName(eventId: string, name: string): Promise<Sector | null> {
    for (const sector of this.items.values()) {
      if (sector.eventId === eventId && sector.name === name) {
        return sector;
      }
    }
    return null;
  }
}
