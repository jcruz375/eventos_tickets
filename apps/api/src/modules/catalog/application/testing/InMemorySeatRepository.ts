import type { Seat } from '@/modules/catalog/domain/entities/Seat.js';
import type { ISeatRepository } from '@/modules/catalog/domain/repositories/ISeatRepository.js';

export class InMemorySeatRepository implements ISeatRepository {
  private readonly itemsBySector = new Map<string, Seat[]>();

  public async replaceSectorSeats(sectorId: string, seats: Seat[]): Promise<void> {
    this.itemsBySector.set(sectorId, [...seats]);
  }

  public async findBySectorId(sectorId: string): Promise<Seat[]> {
    return [...(this.itemsBySector.get(sectorId) ?? [])];
  }

  public async findBySectorIds(sectorIds: readonly string[]): Promise<Seat[]> {
    const result: Seat[] = [];
    for (const sectorId of sectorIds) {
      const sectorSeats = this.itemsBySector.get(sectorId);
      if (sectorSeats) {
        result.push(...sectorSeats);
      }
    }
    return result;
  }

  public async hasLockedSeats(sectorId: string): Promise<boolean> {
    const sectorSeats = this.itemsBySector.get(sectorId) ?? [];
    return sectorSeats.some((seat) => seat.status === 'RESERVED' || seat.status === 'SOLD');
  }
}
