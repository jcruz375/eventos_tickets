import type {
  ICheckinConflictAlertDto,
  IListEventCheckinConflictsInput,
} from '@/modules/checkin/application/dtos/types.js';
import type { ICheckinCatalogPort } from '@/modules/checkin/application/ports/ICheckinCatalogPort.js';
import { CheckinEventNotFoundError } from '@/modules/checkin/domain/errors/CheckinEventNotFoundError.js';
import { CheckinForbiddenError } from '@/modules/checkin/domain/errors/CheckinForbiddenError.js';
import type { ICheckinLogRepository } from '@/modules/checkin/domain/repositories/ICheckinLogRepository.js';

export class ListEventCheckinConflictsUseCase {
  public constructor(
    private readonly catalogPort: ICheckinCatalogPort,
    private readonly checkinLogRepository: ICheckinLogRepository,
  ) {}

  public async execute(
    input: IListEventCheckinConflictsInput,
  ): Promise<ICheckinConflictAlertDto[]> {
    if (input.actorRole !== 'STAFF' && input.actorRole !== 'ORGANIZER') {
      throw new CheckinForbiddenError();
    }

    const events = await this.catalogPort.findEventsByIds([input.eventId]);
    const event = events[0];
    if (!event) {
      throw new CheckinEventNotFoundError(input.eventId);
    }

    if (input.actorRole === 'ORGANIZER' && event.organizerId !== input.actorId) {
      throw new CheckinForbiddenError();
    }

    const logs = await this.checkinLogRepository.findConflictsByEventId(input.eventId, 50);
    return logs.map((log) => ({
      id: log.id,
      eventId: log.eventId,
      ticketId: log.ticketId ?? '',
      firstGate: log.gateName,
      firstScannedAt: log.scannedAt.toISOString(),
      secondGate: log.gateName,
      secondScannedAt: log.scannedAt.toISOString(),
      detectedAt: log.syncedAt.toISOString(),
    }));
  }
}
