import type {
  ICheckinBundleTicketDto,
  ICheckinConflictAlertDto,
  ISyncOfflineCheckinResultDto,
  ISyncOfflineCheckinsInput,
  ISyncOfflineCheckinsOutput,
} from '@/modules/checkin/application/dtos/types.js';
import type { ICheckinAlertPublisher } from '@/modules/checkin/application/ports/ICheckinAlertPublisher.js';
import type { ICheckinCatalogPort } from '@/modules/checkin/application/ports/ICheckinCatalogPort.js';
import type { ICheckinTicketingPort } from '@/modules/checkin/application/ports/ICheckinTicketingPort.js';
import { CheckinLog } from '@/modules/checkin/domain/entities/CheckinLog.js';
import { CheckinForbiddenError } from '@/modules/checkin/domain/errors/CheckinForbiddenError.js';
import type { ICheckinLogRepository } from '@/modules/checkin/domain/repositories/ICheckinLogRepository.js';
import type { IClock } from '@/shared/application/IClock.js';
import type { IOutboxRepository } from '@/shared/application/IOutboxRepository.js';
import type { IUnitOfWork } from '@/shared/application/IUnitOfWork.js';
import { ROUTING_KEYS } from '@/shared/infrastructure/messaging/topology.js';

export class SyncOfflineCheckinsUseCase {
  public constructor(
    private readonly ticketingPort: ICheckinTicketingPort,
    private readonly catalogPort: ICheckinCatalogPort,
    private readonly checkinLogRepository: ICheckinLogRepository,
    private readonly outboxRepository: IOutboxRepository,
    private readonly alertPublisher: ICheckinAlertPublisher,
    private readonly unitOfWork: IUnitOfWork,
    private readonly clock: IClock,
  ) {}

  public async execute(input: ISyncOfflineCheckinsInput): Promise<ISyncOfflineCheckinsOutput> {
    if (input.actorRole !== 'STAFF' && input.actorRole !== 'ORGANIZER') {
      throw new CheckinForbiddenError();
    }

    const now = this.clock.now();
    const results: ISyncOfflineCheckinResultDto[] = [];
    const conflicts: ICheckinConflictAlertDto[] = [];

    await this.unitOfWork.run(async (tx) => {
      for (const scan of input.scans) {
        const existingLog = await this.checkinLogRepository.findByClientScanId(
          scan.clientScanId,
          tx,
        );
        if (existingLog) {
          results.push({
            clientScanId: scan.clientScanId,
            ticketId: scan.ticketId,
            result: existingLog.result,
            wasDuplicate: true,
          });
          continue;
        }

        const scannedAt = new Date(scan.scannedAt);
        const ticket = await this.ticketingPort.findTicketForCheckinUpdate(scan.ticketId, tx);

        if (!ticket || ticket.eventId !== input.eventId) {
          const log = CheckinLog.create({
            eventId: input.eventId,
            ticketId: scan.ticketId,
            staffUserId: input.staffUserId,
            gateName: scan.gateName,
            result: 'INVALID_QR',
            wasOffline: true,
            clientScanId: scan.clientScanId,
            scannedAt,
            syncedAt: now,
          });
          await this.checkinLogRepository.save(log, tx);
          results.push({
            clientScanId: scan.clientScanId,
            ticketId: scan.ticketId,
            result: 'INVALID_QR',
            wasDuplicate: false,
          });
          continue;
        }

        if (ticket.status === 'ACTIVE') {
          await this.ticketingPort.applyTicketCheckinState(
            {
              ticketId: ticket.id,
              status: 'CHECKED_IN',
              checkedInAt: scannedAt,
              checkedInGate: scan.gateName,
            },
            tx,
          );
          const log = CheckinLog.create({
            eventId: input.eventId,
            ticketId: ticket.id,
            staffUserId: input.staffUserId,
            gateName: scan.gateName,
            result: 'APPROVED',
            wasOffline: true,
            clientScanId: scan.clientScanId,
            scannedAt,
            syncedAt: now,
          });
          await this.checkinLogRepository.save(log, tx);
          results.push({
            clientScanId: scan.clientScanId,
            ticketId: ticket.id,
            result: 'APPROVED',
            wasDuplicate: false,
          });
          continue;
        }

        const existingCheckedInAt = ticket.checkedInAt ?? now;
        const existingGate = ticket.checkedInGate ?? 'Portão desconhecido';
        const isIncomingEarlier = scannedAt.getTime() < existingCheckedInAt.getTime();
        const firstGate = isIncomingEarlier ? scan.gateName : existingGate;
        const firstScannedAt = isIncomingEarlier ? scannedAt : existingCheckedInAt;
        const secondGate = isIncomingEarlier ? existingGate : scan.gateName;
        const secondScannedAt = isIncomingEarlier ? existingCheckedInAt : scannedAt;

        await this.ticketingPort.applyTicketCheckinState(
          {
            ticketId: ticket.id,
            status: 'CONFLICT_FLAGGED',
            checkedInAt: firstScannedAt,
            checkedInGate: firstGate,
          },
          tx,
        );

        const conflictLog = CheckinLog.create({
          eventId: input.eventId,
          ticketId: ticket.id,
          staffUserId: input.staffUserId,
          gateName: scan.gateName,
          result: 'CONFLICT_OFFLINE',
          wasOffline: true,
          clientScanId: scan.clientScanId,
          scannedAt,
          syncedAt: now,
        });
        await this.checkinLogRepository.save(conflictLog, tx);

        const alert: ICheckinConflictAlertDto = {
          id: conflictLog.id,
          eventId: input.eventId,
          ticketId: ticket.id,
          firstGate,
          firstScannedAt: firstScannedAt.toISOString(),
          secondGate,
          secondScannedAt: secondScannedAt.toISOString(),
          detectedAt: now.toISOString(),
        };
        conflicts.push(alert);

        await this.outboxRepository.save(
          [
            {
              aggregateType: 'checkin',
              aggregateId: ticket.id,
              eventType: ROUTING_KEYS.CHECKIN_CONFLICT,
              payload: {
                ...alert,
              },
              occurredAt: now,
            },
          ],
          tx,
        );

        results.push({
          clientScanId: scan.clientScanId,
          ticketId: ticket.id,
          result: 'CONFLICT_OFFLINE',
          wasDuplicate: false,
        });
      }
    });

    for (const alert of conflicts) {
      await this.alertPublisher.publishConflictAlert(input.eventId, alert);
    }

    const sinceDate = input.sinceCursor ? new Date(input.sinceCursor) : new Date(0);
    const deltaRecords = await this.ticketingPort.listEventTicketDeltasForCheckin(
      input.eventId,
      sinceDate,
    );
    const sectorIds = [...new Set(deltaRecords.map((ticket) => ticket.sectorId))];
    const sectors = sectorIds.length > 0 ? await this.catalogPort.findSectorsByIds(sectorIds) : [];
    const sectorNameById = new Map<string, string>(
      sectors.map((sector) => [sector.id, sector.name]),
    );

    const deltaTickets: ICheckinBundleTicketDto[] = deltaRecords.map((ticket) => ({
      ticketId: ticket.id,
      eventId: ticket.eventId,
      sectorId: ticket.sectorId,
      sectorName: sectorNameById.get(ticket.sectorId) ?? 'Setor',
      seatId: ticket.seatId,
      ownerName: ticket.ownerName,
      pricingTier: ticket.pricingTier,
      status: ticket.status,
      totpSecret: ticket.totpSecret,
      transferVersion: ticket.transferVersion,
      checkedInAt: ticket.checkedInAt ? ticket.checkedInAt.toISOString() : null,
      checkedInGate: ticket.checkedInGate,
    }));

    return {
      syncedCount: results.filter((item) => !item.wasDuplicate).length,
      nextCursor: now.toISOString(),
      results,
      conflicts,
      deltaTickets,
    };
  }
}
