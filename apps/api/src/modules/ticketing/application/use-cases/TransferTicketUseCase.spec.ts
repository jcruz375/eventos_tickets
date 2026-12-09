import { describe, expect, it } from 'vitest';
import type {
  IEventReservationPolicy,
  ITicketingCatalogPort,
} from '@/modules/ticketing/application/ports/ITicketingCatalogPort.js';
import type { ITicketingIdentityPort } from '@/modules/ticketing/application/ports/ITicketingIdentityPort.js';
import { FakeTotpSecretProtector } from '@/modules/ticketing/application/testing/FakeTotpSecretProtector.js';
import { InMemoryEventCpfQuotaRepository } from '@/modules/ticketing/application/testing/InMemoryEventCpfQuotaRepository.js';
import { InMemoryTicketRepository } from '@/modules/ticketing/application/testing/InMemoryTicketRepository.js';
import { InMemoryTicketTransferRepository } from '@/modules/ticketing/application/testing/InMemoryTicketTransferRepository.js';
import { TransferTicketUseCase } from '@/modules/ticketing/application/use-cases/TransferTicketUseCase.js';
import { EventCpfQuota } from '@/modules/ticketing/domain/entities/EventCpfQuota.js';
import { Ticket } from '@/modules/ticketing/domain/entities/Ticket.js';
import { CpfLimitExceededError } from '@/modules/ticketing/domain/errors/CpfLimitExceededError.js';
import { SelfTransferNotAllowedError } from '@/modules/ticketing/domain/errors/SelfTransferNotAllowedError.js';
import { TicketCannotBeTransferredError } from '@/modules/ticketing/domain/errors/TicketCannotBeTransferredError.js';
import { TicketNotOwnedError } from '@/modules/ticketing/domain/errors/TicketNotOwnedError.js';
import { TransferCutoffPassedError } from '@/modules/ticketing/domain/errors/TransferCutoffPassedError.js';
import type { ITransactionContext, IUnitOfWork } from '@/shared/application/IUnitOfWork.js';
import type { IOutboxEvent, IOutboxRepository } from '@/shared/application/IOutboxRepository.js';
import { hashCpf } from '@/shared/infrastructure/crypto/hmac.js';

const PEPPER = 'test-pepper';

// eslint-disable-next-line @typescript-eslint/explicit-function-return-type
function makeHarness(options?: {
  now?: Date;
  startsAt?: Date;
  transferCutoffHours?: number;
  maxTicketsPerCpf?: number;
}) {
  const now = options?.now ?? new Date('2026-12-01T12:00:00.000Z');
  const startsAt = options?.startsAt ?? new Date('2026-12-10T20:00:00.000Z');
  const transferCutoffHours = options?.transferCutoffHours ?? 2;
  const maxTicketsPerCpf = options?.maxTicketsPerCpf ?? 4;

  const ticketRepository = new InMemoryTicketRepository();
  const ticketTransferRepository = new InMemoryTicketTransferRepository();
  const cpfQuotaRepository = new InMemoryEventCpfQuotaRepository();
  const totpSecretProtector = new FakeTotpSecretProtector();
  const outboxEvents: IOutboxEvent[] = [];

  const outboxRepository: IOutboxRepository = {
    save: async (events) => {
      outboxEvents.push(...events);
    },
    claimPending: async () => [],
    markPublished: async () => undefined,
    markFailed: async () => undefined,
  };

  const unitOfWork: IUnitOfWork = {
    run: async <T>(work: (tx: ITransactionContext) => Promise<T>): Promise<T> =>
      work({} as ITransactionContext),
  };

  const policy: IEventReservationPolicy = {
    id: 'event-1',
    organizerId: 'org-1',
    title: 'Show Rock',
    venueName: 'Arena',
    status: 'PUBLISHED',
    salesOpenAt: new Date('2026-11-01T10:00:00.000Z'),
    startsAt,
    transferCutoffHours,
    maxTicketsPerCpf,
    reservationTtlSeconds: 600,
  };

  const catalogPort = {
    findEventReservationPolicy: async () => policy,
  } as unknown as ITicketingCatalogPort;

  const users = [
    {
      id: 'user-sender',
      name: 'Alice',
      email: 'alice@example.com',
      cpfHash: hashCpf('11111111111', PEPPER),
      cpfMasked: '***.111.111-**',
    },
    {
      id: 'user-recipient',
      name: 'Bob',
      email: 'bob@example.com',
      cpfHash: hashCpf('22222222222', PEPPER),
      cpfMasked: '***.222.222-**',
    },
  ];

  const identityPort: ITicketingIdentityPort = {
    findUserIdentityById: async (id) => users.find((u) => u.id === id) ?? null,
    findUserIdentityByEmail: async (email) => users.find((u) => u.email === email) ?? null,
    findUserIdentityByCpfHash: async (cpfHash) => users.find((u) => u.cpfHash === cpfHash) ?? null,
  };

  const useCase = new TransferTicketUseCase(
    ticketRepository,
    ticketTransferRepository,
    cpfQuotaRepository,
    catalogPort,
    identityPort,
    totpSecretProtector,
    outboxRepository,
    unitOfWork,
    PEPPER,
    () => now,
  );

  return {
    useCase,
    ticketRepository,
    ticketTransferRepository,
    cpfQuotaRepository,
    totpSecretProtector,
    outboxEvents,
    sender: users[0]!,
    recipient: users[1]!,
  };
}

describe('TransferTicketUseCase', () => {
  it('transfers ticket, rotates TOTP secret, increments transferVersion, updates CPF quotas and emits outbox event', async () => {
    const h = makeHarness();
    const initialSecret = h.totpSecretProtector.generateAndEncrypt();
    const ticket = Ticket.issue({
      id: 'ticket-1',
      orderItemId: 'oi-1',
      eventId: 'event-1',
      sectorId: 'sector-1',
      seatId: null,
      ownerId: h.sender.id,
      ownerCpfHash: h.sender.cpfHash,
      ownerName: h.sender.name,
      pricingTier: 'FULL',
      totpSecretEncrypted: initialSecret,
      createdAt: new Date('2026-12-01T10:00:00.000Z'),
    });
    await h.ticketRepository.saveMany([ticket]);
    await h.cpfQuotaRepository.save(
      new EventCpfQuota({
        eventId: 'event-1',
        cpfHash: h.sender.cpfHash,
        reservedCount: 0,
        ownedCount: 1,
      }),
    );

    const result = await h.useCase.execute({
      actorUserId: h.sender.id,
      ticketId: 'ticket-1',
      recipientEmail: 'bob@example.com',
    });

    expect(result.ownerId).toBe(h.recipient.id);
    expect(result.ownerName).toBe('Bob');
    expect(result.transferVersion).toBe(2);

    const updated = (await h.ticketRepository.findByOwnerId(h.recipient.id))[0]!;
    expect(updated.totpSecretEncrypted).not.toBe(initialSecret);
    expect(h.ticketTransferRepository.listAll()).toHaveLength(1);
    expect(h.outboxEvents).toHaveLength(1);
    expect(h.outboxEvents[0]?.eventType).toBe('ticket.transferred');
  });

  it('throws CpfLimitExceededError when recipient is at maxTicketsPerCpf', async () => {
    const h = makeHarness({ maxTicketsPerCpf: 1 });
    const ticket = Ticket.issue({
      id: 'ticket-1',
      orderItemId: 'oi-1',
      eventId: 'event-1',
      sectorId: 'sector-1',
      seatId: null,
      ownerId: h.sender.id,
      ownerCpfHash: h.sender.cpfHash,
      ownerName: h.sender.name,
      pricingTier: 'FULL',
      totpSecretEncrypted: 'enc',
      createdAt: new Date(),
    });
    await h.ticketRepository.saveMany([ticket]);
    await h.cpfQuotaRepository.save(
      new EventCpfQuota({
        eventId: 'event-1',
        cpfHash: h.recipient.cpfHash,
        reservedCount: 0,
        ownedCount: 1,
      }),
    );

    await expect(
      h.useCase.execute({
        actorUserId: h.sender.id,
        ticketId: 'ticket-1',
        recipientCpf: '222.222.222-22',
      }),
    ).rejects.toBeInstanceOf(CpfLimitExceededError);
  });

  it('throws TransferCutoffPassedError when within transferCutoffHours', async () => {
    const h = makeHarness({
      now: new Date('2026-12-10T19:00:00.000Z'),
      startsAt: new Date('2026-12-10T20:00:00.000Z'),
      transferCutoffHours: 2,
    });
    const ticket = Ticket.issue({
      id: 'ticket-1',
      orderItemId: 'oi-1',
      eventId: 'event-1',
      sectorId: 'sector-1',
      seatId: null,
      ownerId: h.sender.id,
      ownerCpfHash: h.sender.cpfHash,
      ownerName: h.sender.name,
      pricingTier: 'FULL',
      totpSecretEncrypted: 'enc',
      createdAt: new Date(),
    });
    await h.ticketRepository.saveMany([ticket]);

    await expect(
      h.useCase.execute({
        actorUserId: h.sender.id,
        ticketId: 'ticket-1',
        recipientEmail: 'bob@example.com',
      }),
    ).rejects.toBeInstanceOf(TransferCutoffPassedError);
  });

  it('throws TicketNotOwnedError, SelfTransferNotAllowedError, and TicketCannotBeTransferredError', async () => {
    const h = makeHarness();
    const ticket = Ticket.issue({
      id: 'ticket-1',
      orderItemId: 'oi-1',
      eventId: 'event-1',
      sectorId: 'sector-1',
      seatId: null,
      ownerId: h.sender.id,
      ownerCpfHash: h.sender.cpfHash,
      ownerName: h.sender.name,
      pricingTier: 'FULL',
      totpSecretEncrypted: 'enc',
      createdAt: new Date(),
    });
    await h.ticketRepository.saveMany([ticket]);

    await expect(
      h.useCase.execute({
        actorUserId: h.sender.id,
        ticketId: 'ticket-1',
        recipientEmail: 'alice@example.com',
      }),
    ).rejects.toBeInstanceOf(SelfTransferNotAllowedError);

    await expect(
      h.useCase.execute({
        actorUserId: h.recipient.id,
        ticketId: 'ticket-1',
        recipientEmail: 'alice@example.com',
      }),
    ).rejects.toBeInstanceOf(TicketNotOwnedError);

    ticket.cancel();
    await h.ticketRepository.updateMany([ticket]);
    await expect(
      h.useCase.execute({
        actorUserId: h.sender.id,
        ticketId: 'ticket-1',
        recipientEmail: 'bob@example.com',
      }),
    ).rejects.toBeInstanceOf(TicketCannotBeTransferredError);
  });
});
