import { Event } from '@/modules/catalog/domain/entities/Event.js';
import { Seat } from '@/modules/catalog/domain/entities/Seat.js';
import { Sector } from '@/modules/catalog/domain/entities/Sector.js';
import { TicketBatch } from '@/modules/catalog/domain/entities/TicketBatch.js';
import { FakeObjectStorageService } from '@/modules/catalog/application/testing/FakeObjectStorageService.js';
import { InMemoryEventRepository } from '@/modules/catalog/application/testing/InMemoryEventRepository.js';
import { InMemorySeatRepository } from '@/modules/catalog/application/testing/InMemorySeatRepository.js';
import { InMemorySectorRepository } from '@/modules/catalog/application/testing/InMemorySectorRepository.js';
import { InMemoryTicketBatchRepository } from '@/modules/catalog/application/testing/InMemoryTicketBatchRepository.js';
import { createCatalogModuleWithDeps, type ICatalogModule } from '@/modules/catalog/index.js';
import { User } from '@/modules/identity/domain/entities/User.js';
import { Email } from '@/modules/identity/domain/value-objects/Email.js';
import type { IUserIdentitySummary } from '@/modules/identity/index.js';
import { InMemorySeatLockService } from '@/modules/ticketing/application/testing/InMemorySeatLockService.js';
import { InMemoryEventCpfQuotaRepository } from '@/modules/ticketing/application/testing/InMemoryEventCpfQuotaRepository.js';
import { InMemoryOrderRepository } from '@/modules/ticketing/application/testing/InMemoryOrderRepository.js';
import { InMemoryTicketRepository } from '@/modules/ticketing/application/testing/InMemoryTicketRepository.js';
import { FakeTotpSecretProtector } from '@/modules/ticketing/application/testing/FakeTotpSecretProtector.js';
import type { ITicketingIdentityPort } from '@/modules/ticketing/application/ports/ITicketingIdentityPort.js';
import { CancelReservationUseCase } from '@/modules/ticketing/application/use-cases/CancelReservationUseCase.js';
import { GetMyActiveReservationUseCase } from '@/modules/ticketing/application/use-cases/GetMyActiveReservationUseCase.js';
import { GetOrderByIdUseCase } from '@/modules/ticketing/application/use-cases/GetOrderByIdUseCase.js';
import { ReleaseExpiredReservationUseCase } from '@/modules/ticketing/application/use-cases/ReleaseExpiredReservationUseCase.js';
import { ReserveSeatsUseCase } from '@/modules/ticketing/application/use-cases/ReserveSeatsUseCase.js';
import { createTicketingModuleWithDeps, type ITicketingModule } from '@/modules/ticketing/index.js';
import type { IClock } from '@/shared/application/IClock.js';
import type { ITransactionContext, IUnitOfWork } from '@/shared/application/IUnitOfWork.js';
import { InMemoryIdempotencyStore } from '@/shared/application/testing/InMemoryIdempotencyStore.js';
import { InMemoryOutboxRepository } from '@/shared/application/testing/InMemoryOutboxRepository.js';
import { InMemoryRateLimiter } from '@/shared/application/testing/InMemoryRateLimiter.js';

export class MutableClock implements IClock {
  public current: Date;

  public constructor(initial: Date = new Date('2026-06-01T12:00:00.000Z')) {
    this.current = initial;
  }

  public now(): Date {
    return new Date(this.current.getTime());
  }

  public advanceSeconds(seconds: number): void {
    this.current = new Date(this.current.getTime() + seconds * 1000);
  }
}

export class SerializedInMemoryUnitOfWork implements IUnitOfWork {
  private chain: Promise<void> = Promise.resolve();

  public async run<TResult>(work: (tx: ITransactionContext) => Promise<TResult>): Promise<TResult> {
    let release!: () => void;
    const prev = this.chain;
    this.chain = new Promise<void>((resolve) => {
      release = resolve;
    });
    await prev;
    try {
      return await work({ client: {} });
    } finally {
      release();
    }
  }
}

export interface ITicketingHarness {
  clock: MutableClock;
  unitOfWork: SerializedInMemoryUnitOfWork;
  eventRepository: InMemoryEventRepository;
  sectorRepository: InMemorySectorRepository;
  seatRepository: InMemorySeatRepository;
  batchRepository: InMemoryTicketBatchRepository;
  orderRepository: InMemoryOrderRepository;
  ticketRepository: InMemoryTicketRepository;
  totpSecretProtector: FakeTotpSecretProtector;
  cpfQuotaRepository: InMemoryEventCpfQuotaRepository;
  outboxRepository: InMemoryOutboxRepository;
  seatLockService: InMemorySeatLockService;
  idempotencyStore: InMemoryIdempotencyStore;
  rateLimiter: InMemoryRateLimiter;
  catalogModule: ICatalogModule;
  ticketingModule: ITicketingModule;
  usersById: Map<string, IUserIdentitySummary>;
  reserveSeats: ReserveSeatsUseCase;
  releaseExpired: ReleaseExpiredReservationUseCase;
  cancelReservation: CancelReservationUseCase;
  getMyActiveReservation: GetMyActiveReservationUseCase;
  getOrderById: GetOrderByIdUseCase;
  seedBuyer(id: string, name?: string, cpfHash?: string): IUserIdentitySummary;
  seedPublishedEvent(overrides?: {
    maxTicketsPerCpf?: number;
    reservationTtlSeconds?: number;
    salesOpenAt?: Date;
  }): Promise<{
    event: Event;
    seatedSector: Sector;
    gaSector: Sector;
    seats: Seat[];
    seatedBatch1: TicketBatch;
    seatedBatch2: TicketBatch;
    gaBatch1: TicketBatch;
  }>;
}

export function makeTicketingHarness(): ITicketingHarness {
  const clock = new MutableClock();
  const unitOfWork = new SerializedInMemoryUnitOfWork();
  const eventRepository = new InMemoryEventRepository();
  const sectorRepository = new InMemorySectorRepository();
  const seatRepository = new InMemorySeatRepository();
  const batchRepository = new InMemoryTicketBatchRepository();
  const orderRepository = new InMemoryOrderRepository();
  const ticketRepository = new InMemoryTicketRepository();
  const totpSecretProtector = new FakeTotpSecretProtector();
  const cpfQuotaRepository = new InMemoryEventCpfQuotaRepository();
  const outboxRepository = new InMemoryOutboxRepository();
  const seatLockService = new InMemorySeatLockService(clock);
  const idempotencyStore = new InMemoryIdempotencyStore();
  const rateLimiter = new InMemoryRateLimiter(clock);
  const usersById = new Map<string, IUserIdentitySummary>();

  const catalogModule = createCatalogModuleWithDeps({
    eventRepository,
    sectorRepository,
    seatRepository,
    batchRepository,
    objectStorage: new FakeObjectStorageService(),
    unitOfWork,
    accessTokenVerifier: { verifyAccessToken: () => null },
  });

  const identityPort: ITicketingIdentityPort = {
    findUserIdentityById: async (userId: string) => usersById.get(userId) ?? null,
    findUserIdentityByEmail: async (email: string) =>
      Array.from(usersById.values()).find((u) => u.email === email) ?? null,
    findUserIdentityByCpfHash: async (cpfHash: string) =>
      Array.from(usersById.values()).find((u) => u.cpfHash === cpfHash) ?? null,
  };

  const ticketingModule = createTicketingModuleWithDeps({
    orderRepository,
    ticketRepository,
    cpfQuotaRepository,
    catalogPort: catalogModule.facade,
    identityPort,
    seatLockService,
    totpSecretProtector,
    outboxRepository,
    idempotencyStore,
    rateLimiter,
    unitOfWork,
    clock,
  });

  const reserveSeats = new ReserveSeatsUseCase(
    orderRepository,
    cpfQuotaRepository,
    catalogModule.facade,
    identityPort,
    seatLockService,
    outboxRepository,
    unitOfWork,
    clock,
  );
  const releaseExpired = new ReleaseExpiredReservationUseCase(
    orderRepository,
    cpfQuotaRepository,
    catalogModule.facade,
    seatLockService,
    outboxRepository,
    unitOfWork,
    clock,
  );
  const cancelReservation = new CancelReservationUseCase(
    orderRepository,
    cpfQuotaRepository,
    catalogModule.facade,
    seatLockService,
    outboxRepository,
    unitOfWork,
    clock,
  );
  const getMyActiveReservation = new GetMyActiveReservationUseCase(orderRepository, clock);
  const getOrderById = new GetOrderByIdUseCase(orderRepository, clock);

  const seedBuyer = (
    id: string,
    name = 'Buyer Demo',
    cpfHash = `cpf-hash-${id}`,
  ): IUserIdentitySummary => {
    const user = User.reconstitute(
      {
        name,
        email: Email.create(`${id}@example.com`),
        cpfEncrypted: 'enc',
        cpfHash,
        cpfMasked: '***.456.789-**',
        passwordHash: 'hash',
        role: 'BUYER',
        createdAt: clock.now(),
      },
      id,
    );
    const summary: IUserIdentitySummary = {
      id: user.id,
      name: user.name,
      email: user.email.value,
      cpfHash: user.cpfHash,
      cpfMasked: user.cpfMasked,
    };
    usersById.set(id, summary);
    return summary;
  };

  const seedPublishedEvent: ITicketingHarness['seedPublishedEvent'] = async (overrides = {}) => {
    const event = Event.create({
      organizerId: '11111111-1111-4111-8111-111111111111',
      title: 'Festival Teste',
      venueName: 'Arena Central',
      salesOpenAt: overrides.salesOpenAt ?? new Date('2026-06-01T10:00:00.000Z'),
      startsAt: new Date('2026-08-01T20:00:00.000Z'),
      maxTicketsPerCpf: overrides.maxTicketsPerCpf ?? 4,
      reservationTtlSeconds: overrides.reservationTtlSeconds ?? 600,
    });
    event.publish();
    await eventRepository.save(event);

    const seatedSector = Sector.create({
      eventId: event.id,
      name: 'Cadeira A',
      kind: 'SEATED',
      capacity: 10,
      halfPriceRatio: 0.4,
      svgShape: { kind: 'RECT', x: 0, y: 0, width: 100, height: 100 },
    });
    await sectorRepository.save(seatedSector);

    const seats: Seat[] = [];
    for (let col = 1; col <= 10; col += 1) {
      seats.push(
        Seat.create({
          sectorId: seatedSector.id,
          rowLabel: 'A',
          colNumber: col,
          isBlocked: false,
        }),
      );
    }
    await seatRepository.replaceSectorSeats(seatedSector.id, seats);

    const seatedBatch1 = TicketBatch.create({
      sectorId: seatedSector.id,
      name: '1º Lote',
      sortOrder: 1,
      priceCents: 10000,
      capacity: 2,
    });
    const seatedBatch2 = TicketBatch.create({
      sectorId: seatedSector.id,
      name: '2º Lote',
      sortOrder: 2,
      priceCents: 15000,
      capacity: 8,
    });
    await batchRepository.save(seatedBatch1);
    await batchRepository.save(seatedBatch2);

    const gaSector = Sector.create({
      eventId: event.id,
      name: 'Pista',
      kind: 'GENERAL_ADMISSION',
      capacity: 10,
      halfPriceRatio: 0.4,
      svgShape: { kind: 'RECT', x: 120, y: 0, width: 100, height: 100 },
    });
    await sectorRepository.save(gaSector);

    const gaBatch1 = TicketBatch.create({
      sectorId: gaSector.id,
      name: 'Lote Único Pista',
      sortOrder: 1,
      priceCents: 8000,
      capacity: 10,
    });
    await batchRepository.save(gaBatch1);

    return {
      event,
      seatedSector,
      gaSector,
      seats,
      seatedBatch1,
      seatedBatch2,
      gaBatch1,
    };
  };

  return {
    clock,
    unitOfWork,
    eventRepository,
    sectorRepository,
    seatRepository,
    batchRepository,
    orderRepository,
    ticketRepository,
    totpSecretProtector,
    cpfQuotaRepository,
    outboxRepository,
    seatLockService,
    idempotencyStore,
    rateLimiter,
    catalogModule,
    ticketingModule,
    usersById,
    reserveSeats,
    releaseExpired,
    cancelReservation,
    getMyActiveReservation,
    getOrderById,
    seedBuyer,
    seedPublishedEvent,
  };
}
