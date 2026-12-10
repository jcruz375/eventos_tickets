import { describe, expect, it } from 'vitest';
import type { ICheckinConflictAlertDto } from '@/modules/checkin/application/dtos/types.js';
import type { ICheckinAlertPublisher } from '@/modules/checkin/application/ports/ICheckinAlertPublisher.js';
import type { ICheckinCatalogPort } from '@/modules/checkin/application/ports/ICheckinCatalogPort.js';
import type {
  ICheckinTicketRecord,
  ICheckinTicketingPort,
} from '@/modules/checkin/application/ports/ICheckinTicketingPort.js';
import { SyncOfflineCheckinsUseCase } from '@/modules/checkin/application/use-cases/SyncOfflineCheckinsUseCase.js';
import type { CheckinLog } from '@/modules/checkin/domain/entities/CheckinLog.js';
import type { ICheckinLogRepository } from '@/modules/checkin/domain/repositories/ICheckinLogRepository.js';
import type { IClock } from '@/shared/application/IClock.js';
import type {
  IOutboxEventRecord,
  IOutboxRepository,
} from '@/shared/application/IOutboxRepository.js';
import type { IUnitOfWork } from '@/shared/application/IUnitOfWork.js';

const EVENT_ID = '11111111-1111-4111-8111-111111111111';
const SECTOR_ID = '22222222-2222-4222-8222-222222222222';
const TICKET_ID = '44444444-4444-4444-8444-444444444444';
const STAFF_ID = '55555555-5555-4555-8555-555555555555';

function makeSyncHarness(initialTicket: ICheckinTicketRecord): {
  useCase: SyncOfflineCheckinsUseCase;
  getTicket: () => ICheckinTicketRecord;
  logs: CheckinLog[];
  outbox: IOutboxEventRecord[];
  publishedAlerts: ICheckinConflictAlertDto[];
} {
  let ticket = { ...initialTicket };
  const logs: CheckinLog[] = [];
  const outbox: IOutboxEventRecord[] = [];
  const publishedAlerts: ICheckinConflictAlertDto[] = [];

  const ticketingPort: ICheckinTicketingPort = {
    listEventTicketsForCheckin: async () => [ticket],
    listEventTicketDeltasForCheckin: async () => [ticket],
    findTicketForCheckinUpdate: async (id) => (ticket.id === id ? ticket : null),
    applyTicketCheckinState: async (input) => {
      if (ticket.id === input.ticketId) {
        ticket = {
          ...ticket,
          status: input.status,
          checkedInAt: input.checkedInAt,
          checkedInGate: input.checkedInGate,
        };
      }
    },
  };

  const catalogPort: ICheckinCatalogPort = {
    findEventsByIds: async () => [],
    findSectorsByIds: async () => [
      {
        id: SECTOR_ID,
        eventId: EVENT_ID,
        name: 'Pista',
        kind: 'GENERAL_ADMISSION',
        capacity: 100,
        halfPriceQuota: 40,
        halfPriceReservedCount: 0,
        halfPriceSoldCount: 0,
        seatGridConfig: null,
        batches: [],
      },
    ],
  };

  const checkinLogRepository: ICheckinLogRepository = {
    findByClientScanId: async (clientScanId) =>
      logs.find((log) => log.clientScanId === clientScanId) ?? null,
    save: async (log) => {
      logs.push(log);
    },
    findConflictsByEventId: async () => [],
  };

  const outboxRepository: IOutboxRepository = {
    save: async (events) => {
      outbox.push(...events);
    },
    claimPendingBatch: async () => [],
    markPublished: async () => undefined,
    markFailed: async () => undefined,
  };

  const alertPublisher: ICheckinAlertPublisher = {
    publishConflictAlert: async (_eventId, alert) => {
      publishedAlerts.push(alert);
    },
  };

  const unitOfWork: IUnitOfWork = {
    run: async (fn) => fn({ client: {} }),
  };

  const clock: IClock = {
    now: () => new Date('2026-12-10T20:00:00.000Z'),
  };

  const useCase = new SyncOfflineCheckinsUseCase(
    ticketingPort,
    catalogPort,
    checkinLogRepository,
    outboxRepository,
    alertPublisher,
    unitOfWork,
    clock,
  );

  return { useCase, getTicket: () => ticket, logs, outbox, publishedAlerts };
}

describe('SyncOfflineCheckinsUseCase', () => {
  it('is 100% idempotent when the same clientScanId is sent twice', async () => {
    const { useCase, getTicket, logs } = makeSyncHarness({
      id: TICKET_ID,
      eventId: EVENT_ID,
      sectorId: SECTOR_ID,
      seatId: null,
      ownerName: 'João',
      pricingTier: 'FULL',
      status: 'ACTIVE',
      totpSecret: 'secret',
      transferVersion: 1,
      checkedInAt: null,
      checkedInGate: null,
    });

    const batch = {
      eventId: EVENT_ID,
      staffUserId: STAFF_ID,
      actorRole: 'STAFF',
      scans: [
        {
          clientScanId: 'scan-uuid-1',
          ticketId: TICKET_ID,
          gateName: 'Portão A',
          gateSectorId: SECTOR_ID,
          scannedAt: '2026-12-10T19:40:00.000Z',
        },
      ],
    };

    const first = await useCase.execute(batch);
    const second = await useCase.execute(batch);

    expect(first.syncedCount).toBe(1);
    expect(first.results[0]?.wasDuplicate).toBe(false);
    expect(second.syncedCount).toBe(0);
    expect(second.results[0]?.wasDuplicate).toBe(true);
    expect(getTicket().status).toBe('CHECKED_IN');
    expect(logs).toHaveLength(1);
  });

  it('detects CONFLICT_OFFLINE with first-scanned-wins and publishes alert + outbox', async () => {
    const { useCase, getTicket, outbox, publishedAlerts } = makeSyncHarness({
      id: TICKET_ID,
      eventId: EVENT_ID,
      sectorId: SECTOR_ID,
      seatId: null,
      ownerName: 'João',
      pricingTier: 'FULL',
      status: 'CHECKED_IN',
      totpSecret: 'secret',
      transferVersion: 1,
      checkedInAt: new Date('2026-12-10T19:45:00.000Z'),
      checkedInGate: 'Portão B',
    });

    const res = await useCase.execute({
      eventId: EVENT_ID,
      staffUserId: STAFF_ID,
      actorRole: 'STAFF',
      scans: [
        {
          clientScanId: 'scan-uuid-2',
          ticketId: TICKET_ID,
          gateName: 'Portão A',
          gateSectorId: SECTOR_ID,
          scannedAt: '2026-12-10T19:40:00.000Z',
        },
      ],
    });

    expect(res.results[0]?.result).toBe('CONFLICT_OFFLINE');
    expect(res.conflicts).toHaveLength(1);
    expect(res.conflicts[0]?.firstGate).toBe('Portão A');
    expect(res.conflicts[0]?.secondGate).toBe('Portão B');
    expect(getTicket().status).toBe('CONFLICT_FLAGGED');
    expect(getTicket().checkedInGate).toBe('Portão A');
    expect(outbox).toHaveLength(1);
    expect(outbox[0]?.eventType).toBe('checkin.conflict');
    expect(publishedAlerts).toHaveLength(1);
  });
});
