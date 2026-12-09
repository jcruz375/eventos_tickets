import type { TSeatStatus } from '@/modules/catalog/domain/constants.js';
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

  public async findByIds(ids: readonly string[]): Promise<Seat[]> {
    const idSet = new Set(ids);
    const result: Seat[] = [];
    for (const sectorSeats of this.itemsBySector.values()) {
      for (const seat of sectorSeats) {
        if (idSet.has(seat.id)) {
          result.push(seat);
        }
      }
    }
    return result;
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

  public async findByIdsForUpdate(seatIds: readonly string[]): Promise<Seat[]> {
    const idSet = new Set(seatIds);
    const result: Seat[] = [];
    for (const sectorSeats of this.itemsBySector.values()) {
      for (const seat of sectorSeats) {
        if (idSet.has(seat.id)) {
          result.push(seat);
        }
      }
    }
    return result.sort((a, b) => a.id.localeCompare(b.id));
  }

  public async updateStatuses(seatIds: readonly string[], status: TSeatStatus): Promise<void> {
    const idSet = new Set(seatIds);
    for (const sectorSeats of this.itemsBySector.values()) {
      for (const seat of sectorSeats) {
        if (!idSet.has(seat.id)) {
          continue;
        }
        if (status === 'RESERVED') {
          seat.reserve();
        } else if (status === 'SOLD') {
          seat.markSold();
        } else if (status === 'AVAILABLE') {
          seat.releaseReservation();
        }
      }
    }
  }

  public async hasLockedSeats(sectorId: string): Promise<boolean> {
    const sectorSeats = this.itemsBySector.get(sectorId) ?? [];
    return sectorSeats.some((seat) => seat.status === 'RESERVED' || seat.status === 'SOLD');
  }
}
