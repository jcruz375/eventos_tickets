import { EventNotFoundError } from '@/modules/catalog/domain/errors/EventNotFoundError.js';
import { EventOwnershipError } from '@/modules/catalog/domain/errors/EventOwnershipError.js';
import { SeatMatrixLockedError } from '@/modules/catalog/domain/errors/SeatMatrixLockedError.js';
import { SectorNotFoundError } from '@/modules/catalog/domain/errors/SectorNotFoundError.js';
import type { IEventRepository } from '@/modules/catalog/domain/repositories/IEventRepository.js';
import type { ISeatRepository } from '@/modules/catalog/domain/repositories/ISeatRepository.js';
import type { ISectorRepository } from '@/modules/catalog/domain/repositories/ISectorRepository.js';

export interface IDeleteSectorInput {
  sectorId: string;
  organizerId: string;
}

export class DeleteSectorUseCase {
  public constructor(
    private readonly eventRepository: IEventRepository,
    private readonly sectorRepository: ISectorRepository,
    private readonly seatRepository: ISeatRepository,
  ) {}

  public async execute(input: IDeleteSectorInput): Promise<boolean> {
    const sector = await this.sectorRepository.findById(input.sectorId);
    if (!sector) {
      throw new SectorNotFoundError(input.sectorId);
    }

    const event = await this.eventRepository.findById(sector.eventId);
    if (!event) {
      throw new EventNotFoundError(sector.eventId);
    }
    if (!event.isOwnedBy(input.organizerId)) {
      throw new EventOwnershipError(event.id);
    }

    const hasLocked = await this.seatRepository.hasLockedSeats(sector.id);
    if (hasLocked) {
      throw new SeatMatrixLockedError(sector.id);
    }

    await this.sectorRepository.delete(sector.id);
    return true;
  }
}
