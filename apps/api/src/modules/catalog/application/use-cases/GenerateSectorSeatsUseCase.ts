import {
  toSectorOutput,
  type IGenerateSectorSeatsInput,
  type ISectorOutput,
} from '@/modules/catalog/application/dtos/types.js';
import { BatchCapacityExceededError } from '@/modules/catalog/domain/errors/BatchCapacityExceededError.js';
import { EventNotFoundError } from '@/modules/catalog/domain/errors/EventNotFoundError.js';
import { EventOwnershipError } from '@/modules/catalog/domain/errors/EventOwnershipError.js';
import { InvalidSectorConfigError } from '@/modules/catalog/domain/errors/InvalidSectorConfigError.js';
import { SeatMatrixLockedError } from '@/modules/catalog/domain/errors/SeatMatrixLockedError.js';
import { SectorNotFoundError } from '@/modules/catalog/domain/errors/SectorNotFoundError.js';
import type { IEventRepository } from '@/modules/catalog/domain/repositories/IEventRepository.js';
import type { ISeatRepository } from '@/modules/catalog/domain/repositories/ISeatRepository.js';
import type { ISectorRepository } from '@/modules/catalog/domain/repositories/ISectorRepository.js';
import type { ITicketBatchRepository } from '@/modules/catalog/domain/repositories/ITicketBatchRepository.js';
import { generateSeatMatrix } from '@/modules/catalog/domain/services/SeatMatrixGenerator.js';
import type { IUnitOfWork } from '@/shared/application/IUnitOfWork.js';

export class GenerateSectorSeatsUseCase {
  public constructor(
    private readonly eventRepository: IEventRepository,
    private readonly sectorRepository: ISectorRepository,
    private readonly seatRepository: ISeatRepository,
    private readonly batchRepository: ITicketBatchRepository,
    private readonly unitOfWork: IUnitOfWork,
  ) {}

  public async execute(input: IGenerateSectorSeatsInput): Promise<ISectorOutput> {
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
    if (sector.kind !== 'SEATED') {
      throw new InvalidSectorConfigError(
        'Apenas setores do tipo SEATED podem gerar matriz de assentos.',
      );
    }

    const matrix = generateSeatMatrix(sector.id, input.gridConfig);

    await this.unitOfWork.run(async (tx) => {
      const hasLocked = await this.seatRepository.hasLockedSeats(sector.id, tx);
      if (hasLocked) {
        throw new SeatMatrixLockedError(sector.id);
      }

      const batches = await this.batchRepository.findBySectorId(sector.id, tx);
      const totalBatchCapacity = batches.reduce((acc, batch) => acc + batch.capacity, 0);
      if (totalBatchCapacity > matrix.activeCapacity) {
        throw new BatchCapacityExceededError(matrix.activeCapacity, totalBatchCapacity);
      }

      sector.applySeatMatrix(matrix.normalizedConfig, matrix.activeCapacity);
      await this.seatRepository.replaceSectorSeats(sector.id, matrix.seats, tx);
      await this.sectorRepository.update(sector, tx);
    });

    return toSectorOutput(sector);
  }
}
