import { describe, expect, it } from 'vitest';
import type { ICheckinCatalogPort } from '@/modules/checkin/application/ports/ICheckinCatalogPort.js';
import type {
  ICheckinTicketRecord,
  ICheckinTicketingPort,
} from '@/modules/checkin/application/ports/ICheckinTicketingPort.js';
import { ValidateTicketOnlineUseCase } from '@/modules/checkin/application/use-cases/ValidateTicketOnlineUseCase.js';
import type { CheckinLog } from '@/modules/checkin/domain/entities/CheckinLog.js';
import { CheckinForbiddenError } from '@/modules/checkin/domain/errors/CheckinForbiddenError.js';
import type { ICheckinLogRepository } from '@/modules/checkin/domain/repositories/ICheckinLogRepository.js';
import { generateTotpCode } from '@/modules/checkin/domain/services/TotpVerifier.js';
import type { IClock } from '@/shared/application/IClock.js';
import type { IUnitOfWork } from '@/shared/application/IUnitOfWork.js';

const EVENT_ID = '11111111-1111-4111-8111-111111111111';
const SECTOR_PISTA_ID = '22222222-2222-4222-8222-222222222222';
const SECTOR_VIP_ID = '33333333-3333-4333-8333-333333333333';
const TICKET_ID = '44444444-4444-4444-8444-444444444444';
const STAFF_ID = '55555555-5555-4555-8555-555555555555';
const SECRET = 'unit-test-totp-secret-abc';

function makeUseCase(
  initialTicket: ICheckinTicketRecord | null,
  nowMs: number,
): {
  useCase: ValidateTicketOnlineUseCase;
  getTicket: () => ICheckinTicketRecord | null;
  logs: CheckinLog[];
} {
  let ticket = initialTicket ? { ...initialTicket } : null;
  const logs: CheckinLog[] = [];

  const ticketingPort: ICheckinTicketingPort = {
    listEventTicketsForCheckin: async () => (ticket ? [ticket] : []),
    listEventTicketDeltasForCheckin: async () => (ticket ? [ticket] : []),
    findTicketForCheckinUpdate: async (id) => (ticket && ticket.id === id ? ticket : null),
    applyTicketCheckinState: async (input) => {
      if (ticket && ticket.id === input.ticketId) {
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
        id: SECTOR_PISTA_ID,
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
      {
        id: SECTOR_VIP_ID,
        eventId: EVENT_ID,
        name: 'Camarote VIP',
        kind: 'GENERAL_ADMISSION',
        capacity: 50,
        halfPriceQuota: 20,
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

  const unitOfWork: IUnitOfWork = {
    run: async (fn) => fn({ client: {} }),
  };

  const clock: IClock = {
    now: () => new Date(nowMs),
  };

  const useCase = new ValidateTicketOnlineUseCase(
    ticketingPort,
    catalogPort,
    checkinLogRepository,
    unitOfWork,
    clock,
  );

  return { useCase, getTicket: () => ticket, logs };
}

function makeTicket(overrides: Partial<ICheckinTicketRecord> = {}): ICheckinTicketRecord {
  return {
    id: TICKET_ID,
    eventId: EVENT_ID,
    sectorId: SECTOR_PISTA_ID,
    seatId: null,
    ownerName: 'Maria Silva',
    pricingTier: 'FULL',
    status: 'ACTIVE',
    totpSecret: SECRET,
    transferVersion: 1,
    checkedInAt: null,
    checkedInGate: null,
    ...overrides,
  };
}

describe('ValidateTicketOnlineUseCase', () => {
  const nowMs = 1_700_000_010_000;

  it('rejects BUYER role', async () => {
    const { useCase } = makeUseCase(makeTicket(), nowMs);
    await expect(
      useCase.execute({
        eventId: EVENT_ID,
        gateSectorId: SECTOR_PISTA_ID,
        gateName: 'Portão A',
        qrPayload: `${TICKET_ID}:1:12345678`,
        staffUserId: STAFF_ID,
        actorRole: 'BUYER',
      }),
    ).rejects.toBeInstanceOf(CheckinForbiddenError);
  });

  it('approves valid ticket and marks it CHECKED_IN', async () => {
    const { useCase, getTicket } = makeUseCase(makeTicket(), nowMs);
    const code = generateTotpCode(SECRET, nowMs);

    const res = await useCase.execute({
      eventId: EVENT_ID,
      gateSectorId: SECTOR_PISTA_ID,
      gateName: 'Portão A',
      qrPayload: `${TICKET_ID}:1:${code}`,
      staffUserId: STAFF_ID,
      actorRole: 'STAFF',
    });

    expect(res.result).toBe('APPROVED');
    expect(res.color).toBe('GREEN');
    expect(res.ownerName).toBe('Maria Silva');
    expect(getTicket()?.status).toBe('CHECKED_IN');
    expect(getTicket()?.checkedInGate).toBe('Portão A');
  });

  it('returns YELLOW WRONG_SECTOR and does NOT mark ticket as used', async () => {
    const { useCase, getTicket } = makeUseCase(makeTicket(), nowMs);
    const code = generateTotpCode(SECRET, nowMs);

    const res = await useCase.execute({
      eventId: EVENT_ID,
      gateSectorId: SECTOR_VIP_ID,
      gateName: 'Portão VIP',
      qrPayload: `${TICKET_ID}:1:${code}`,
      staffUserId: STAFF_ID,
      actorRole: 'STAFF',
    });

    expect(res.result).toBe('WRONG_SECTOR');
    expect(res.color).toBe('YELLOW');
    expect(res.sectorName).toBe('Pista');
    expect(getTicket()?.status).toBe('ACTIVE');
  });

  it('returns RED ALREADY_USED with previous gate and timestamp', async () => {
    const checkedInAt = new Date('2026-12-10T19:42:00.000Z');
    const { useCase } = makeUseCase(
      makeTicket({ status: 'CHECKED_IN', checkedInAt, checkedInGate: 'Portão B' }),
      nowMs,
    );
    const code = generateTotpCode(SECRET, nowMs);

    const res = await useCase.execute({
      eventId: EVENT_ID,
      gateSectorId: SECTOR_PISTA_ID,
      gateName: 'Portão A',
      qrPayload: `${TICKET_ID}:1:${code}`,
      staffUserId: STAFF_ID,
      actorRole: 'STAFF',
    });

    expect(res.result).toBe('ALREADY_USED');
    expect(res.color).toBe('RED');
    expect(res.checkedInGate).toBe('Portão B');
  });

  it('returns RED TRANSFERRED when transferVersion mismatches', async () => {
    const { useCase } = makeUseCase(makeTicket({ transferVersion: 2 }), nowMs);
    const code = generateTotpCode(SECRET, nowMs);

    const res = await useCase.execute({
      eventId: EVENT_ID,
      gateSectorId: SECTOR_PISTA_ID,
      gateName: 'Portão A',
      qrPayload: `${TICKET_ID}:1:${code}`,
      staffUserId: STAFF_ID,
      actorRole: 'STAFF',
    });

    expect(res.result).toBe('TRANSFERRED');
    expect(res.color).toBe('RED');
  });

  it('returns RED EXPIRED_QR when TOTP code is invalid', async () => {
    const { useCase } = makeUseCase(makeTicket(), nowMs);

    const res = await useCase.execute({
      eventId: EVENT_ID,
      gateSectorId: SECTOR_PISTA_ID,
      gateName: 'Portão A',
      qrPayload: `${TICKET_ID}:1:00000000`,
      staffUserId: STAFF_ID,
      actorRole: 'STAFF',
    });

    expect(res.result).toBe('EXPIRED_QR');
    expect(res.color).toBe('RED');
  });

  it('returns RED CANCELLED when ticket is cancelled', async () => {
    const { useCase } = makeUseCase(makeTicket({ status: 'CANCELLED' }), nowMs);
    const code = generateTotpCode(SECRET, nowMs);

    const res = await useCase.execute({
      eventId: EVENT_ID,
      gateSectorId: SECTOR_PISTA_ID,
      gateName: 'Portão A',
      qrPayload: `${TICKET_ID}:1:${code}`,
      staffUserId: STAFF_ID,
      actorRole: 'STAFF',
    });

    expect(res.result).toBe('CANCELLED');
    expect(res.color).toBe('RED');
  });
});
