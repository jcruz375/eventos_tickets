import {
  toSectorOutput,
  type ICreateSectorInput,
  type ISectorOutput,
} from '@/modules/catalog/application/dtos/types.js';
import { Sector } from '@/modules/catalog/domain/entities/Sector.js';
import { EventNotFoundError } from '@/modules/catalog/domain/errors/EventNotFoundError.js';
import { EventOwnershipError } from '@/modules/catalog/domain/errors/EventOwnershipError.js';
import { SectorNameAlreadyInUseError } from '@/modules/catalog/domain/errors/SectorNameAlreadyInUseError.js';
import type { IEventRepository } from '@/modules/catalog/domain/repositories/IEventRepository.js';
import type { ISectorRepository } from '@/modules/catalog/domain/repositories/ISectorRepository.js';

export class CreateSectorUseCase {
  public constructor(
    private readonly eventRepository: IEventRepository,
    private readonly sectorRepository: ISectorRepository,
  ) {}

  public async execute(input: ICreateSectorInput): Promise<ISectorOutput> {
    const event = await this.eventRepository.findById(input.eventId);
    if (!event) {
      throw new EventNotFoundError(input.eventId);
    }
    if (!event.isOwnedBy(input.organizerId)) {
      throw new EventOwnershipError(event.id);
    }

    const sector = Sector.create({
      eventId: event.id,
      name: input.name,
      kind: input.kind,
      capacity: input.capacity,
      halfPriceRatio: input.halfPriceRatio,
      svgShape: input.svgShape,
    });

    const existing = await this.sectorRepository.findByEventIdAndName(event.id, sector.name);
    if (existing) {
      throw new SectorNameAlreadyInUseError(sector.name);
    }

    await this.sectorRepository.save(sector);
    return toSectorOutput(sector);
  }
}
