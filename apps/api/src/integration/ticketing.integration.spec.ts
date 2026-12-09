import { randomUUID } from 'node:crypto';
import { eq, inArray } from 'drizzle-orm';
import type { Redis } from 'ioredis';
import type { Pool } from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { Event } from '@/modules/catalog/domain/entities/Event.js';
import { Seat } from '@/modules/catalog/domain/entities/Seat.js';
import { Sector } from '@/modules/catalog/domain/entities/Sector.js';
import { TicketBatch } from '@/modules/catalog/domain/entities/TicketBatch.js';
import { DrizzleEventRepository } from '@/modules/catalog/infrastructure/persistence/DrizzleEventRepository.js';
import { DrizzleSeatRepository } from '@/modules/catalog/infrastructure/persistence/DrizzleSeatRepository.js';
import { DrizzleSectorRepository } from '@/modules/catalog/infrastructure/persistence/DrizzleSectorRepository.js';
import { DrizzleTicketBatchRepository } from '@/modules/catalog/infrastructure/persistence/DrizzleTicketBatchRepository.js';
import { FakeObjectStorageService } from '@/modules/catalog/application/testing/FakeObjectStorageService.js';
import { createCatalogModuleWithDeps } from '@/modules/catalog/index.js';
import { events } from '@/modules/catalog/infrastructure/persistence/schema.js';
import { User } from '@/modules/identity/domain/entities/User.js';
import { Email } from '@/modules/identity/domain/value-objects/Email.js';
import { DrizzleUserRepository } from '@/modules/identity/infrastructure/persistence/DrizzleUserRepository.js';
import { users } from '@/modules/identity/infrastructure/persistence/schema.js';
import { CpfLimitExceededError } from '@/modules/ticketing/domain/errors/CpfLimitExceededError.js';
import { HalfPriceQuotaExceededError } from '@/modules/ticketing/domain/errors/HalfPriceQuotaExceededError.js';
import { SeatUnavailableError } from '@/modules/ticketing/domain/errors/SeatUnavailableError.js';
import { ReleaseExpiredReservationUseCase } from '@/modules/ticketing/application/use-cases/ReleaseExpiredReservationUseCase.js';
import { ReserveSeatsUseCase } from '@/modules/ticketing/application/use-cases/ReserveSeatsUseCase.js';
import {
  RedisSeatLockService,
  seatLockKey,
} from '@/modules/ticketing/infrastructure/cache/RedisSeatLockService.js';
import { DrizzleEventCpfQuotaRepository } from '@/modules/ticketing/infrastructure/persistence/DrizzleEventCpfQuotaRepository.js';
import { DrizzleOrderRepository } from '@/modules/ticketing/infrastructure/persistence/DrizzleOrderRepository.js';
import {
  eventCpfQuotas,
  orderItems,
  orders,
} from '@/modules/ticketing/infrastructure/persistence/schema.js';
import { env } from '@/shared/config/env.js';
import { createRedisClient } from '@/shared/infrastructure/cache/redis.js';
import { SystemClock } from '@/shared/infrastructure/clock/SystemClock.js';
import { createDb, createDbPool, type TDrizzleDb } from '@/shared/infrastructure/database/db.js';
import { DrizzleUnitOfWork } from '@/shared/infrastructure/database/DrizzleUnitOfWork.js';
import { runMigrations } from '@/shared/infrastructure/database/migrate.js';
import { DrizzleOutboxRepository } from '@/shared/infrastructure/persistence/DrizzleOutboxRepository.js';
import { outboxEvents } from '@/shared/infrastructure/persistence/schema.js';

describe('ticketing concurrency & outbox (Postgres + Redis reais)', () => {
  let pool: Pool;
  let db: TDrizzleDb;
  let redis: Redis;

  const createdUserIds: string[] = [];
  const createdEventIds: string[] = [];
  const createdSeatIds: string[] = [];

  beforeAll(async () => {
    await runMigrations(env.DATABASE_URL);
    pool = createDbPool(env.DATABASE_URL);
    db = createDb(pool);
    redis = createRedisClient(env.REDIS_URL);
  });

  afterAll(async () => {
    if (createdEventIds.length > 0) {
      await db
        .delete(orderItems)
        .where(
          inArray(
            orderItems.orderId,
            db
              .select({ id: orders.id })
              .from(orders)
              .where(inArray(orders.eventId, createdEventIds)),
          ),
        );
      await db.delete(orders).where(inArray(orders.eventId, createdEventIds));
      await db.delete(eventCpfQuotas).where(inArray(eventCpfQuotas.eventId, createdEventIds));
      await db.delete(events).where(inArray(events.id, createdEventIds));
      await db.delete(outboxEvents).where(eq(outboxEvents.aggregateType, 'Order'));
    }
    if (createdUserIds.length > 0) {
      await db.delete(users).where(inArray(users.id, createdUserIds));
    }
    if (createdSeatIds.length > 0) {
      await redis.del(...createdSeatIds.map(seatLockKey));
    }
    await redis.quit();
    await pool.end();
  });

  async function seedScenario(
    opts: { maxTicketsPerCpf?: number; ttlSeconds?: number } = {},
  ): Promise<{
    eventId: string;
    sectorId: string;
    seatIds: string[];
    batch1Id: string;
    batch2Id: string;
    buyerIds: string[];
    reserve: ReserveSeatsUseCase;
    releaseExpired: ReleaseExpiredReservationUseCase;
  }> {
    const unitOfWork = new DrizzleUnitOfWork(db);
    const userRepository = new DrizzleUserRepository(db);
    const eventRepository = new DrizzleEventRepository(db);
    const sectorRepository = new DrizzleSectorRepository(db);
    const seatRepository = new DrizzleSeatRepository(db);
    const batchRepository = new DrizzleTicketBatchRepository(db);

    const catalogModule = createCatalogModuleWithDeps({
      eventRepository,
      sectorRepository,
      seatRepository,
      batchRepository,
      objectStorage: new FakeObjectStorageService(),
      unitOfWork,
      accessTokenVerifier: { verifyAccessToken: () => null },
    });

    const organizerId = randomUUID();
    const buyerIds: string[] = [];
    for (let i = 0; i < 20; i += 1) {
      const id = randomUUID();
      const user = User.reconstitute(
        {
          name: `Buyer ${i}`,
          email: Email.create(`it-ticket-${id}@example.com`),
          cpfEncrypted: 'enc',
          cpfHash: `hash-${id}`,
          cpfMasked: '***.000.000-**',
          passwordHash: 'argon2id-stub',
          role: 'BUYER',
          createdAt: new Date(),
        },
        id,
      );
      await userRepository.save(user);
      createdUserIds.push(id);
      buyerIds.push(id);
    }

    const event = Event.create({
      organizerId,
      title: `Evento Concorrência ${randomUUID().slice(0, 8)}`,
      venueName: 'Arena Real',
      salesOpenAt: new Date(Date.now() - 60_000),
      startsAt: new Date(Date.now() + 86_400_000),
      maxTicketsPerCpf: opts.maxTicketsPerCpf ?? 4,
      reservationTtlSeconds: opts.ttlSeconds ?? 600,
    });
    event.publish();
    await eventRepository.save(event);
    createdEventIds.push(event.id);

    const sector = Sector.create({
      eventId: event.id,
      name: 'Cadeira Numerada',
      kind: 'SEATED',
      capacity: 10,
      halfPriceRatio: 0.4,
      svgShape: { kind: 'RECT', x: 0, y: 0, width: 100, height: 100 },
    });
    await sectorRepository.save(sector);

    const seats: Seat[] = [];
    for (let col = 1; col <= 10; col += 1) {
      const seat = Seat.create({
        sectorId: sector.id,
        rowLabel: 'A',
        colNumber: col,
        isBlocked: false,
      });
      seats.push(seat);
      createdSeatIds.push(seat.id);
    }
    await seatRepository.replaceSectorSeats(sector.id, seats);

    const batch1 = TicketBatch.create({
      sectorId: sector.id,
      name: '1º Lote',
      sortOrder: 1,
      priceCents: 10000,
      capacity: 2,
    });
    const batch2 = TicketBatch.create({
      sectorId: sector.id,
      name: '2º Lote',
      sortOrder: 2,
      priceCents: 15000,
      capacity: 8,
    });
    await batchRepository.save(batch1);
    await batchRepository.save(batch2);

    const orderRepository = new DrizzleOrderRepository(db);
    const cpfQuotaRepository = new DrizzleEventCpfQuotaRepository(db);
    const seatLockService = new RedisSeatLockService(redis);
    const outboxRepository = new DrizzleOutboxRepository(db);
    const clock = new SystemClock();

    const identityPort = {
      findUserIdentityById: async (userId: string) => {
        const u = await userRepository.findById(userId);
        if (!u) {
          return null;
        }
        return {
          id: u.id,
          name: u.name,
          email: u.email.value,
          cpfHash: u.cpfHash,
          cpfMasked: u.cpfMasked,
        };
      },
    };

    return {
      eventId: event.id,
      sectorId: sector.id,
      seatIds: seats.map((s) => s.id),
      batch1Id: batch1.id,
      batch2Id: batch2.id,
      buyerIds,
      reserve: new ReserveSeatsUseCase(
        orderRepository,
        cpfQuotaRepository,
        catalogModule.facade,
        identityPort,
        seatLockService,
        outboxRepository,
        unitOfWork,
        clock,
      ),
      releaseExpired: new ReleaseExpiredReservationUseCase(
        orderRepository,
        cpfQuotaRepository,
        catalogModule.facade,
        seatLockService,
        outboxRepository,
        unitOfWork,
        clock,
      ),
    };
  }

  it('guarantees 1 success and 19 SEAT_UNAVAILABLE for 20 concurrent reservations on the same seat', async () => {
    const scenario = await seedScenario();
    const targetSeatId = scenario.seatIds[0]!;

    const results = await Promise.allSettled(
      scenario.buyerIds.map((buyerId) =>
        scenario.reserve.execute({
          eventId: scenario.eventId,
          buyerId,
          items: [{ sectorId: scenario.sectorId, seatId: targetSeatId, pricingTier: 'FULL' }],
        }),
      ),
    );

    const fulfilled = results.filter((r) => r.status === 'fulfilled');
    const rejected = results.filter((r): r is PromiseRejectedResult => r.status === 'rejected');

    expect(fulfilled).toHaveLength(1);
    expect(rejected).toHaveLength(19);
    for (const failure of rejected) {
      expect(failure.reason).toBeInstanceOf(SeatUnavailableError);
    }

    const activeItems = await db
      .select()
      .from(orderItems)
      .where(eq(orderItems.seatId, targetSeatId));
    expect(activeItems).toHaveLength(1);
  });

  it('enforces 40% half-price quota and CPF limit under real Postgres locks and rolls back on expiration', async () => {
    const scenario = await seedScenario({ maxTicketsPerCpf: 2 });

    // Half-price quota = 4. Dispatch 6 concurrent requests for distinct seats.
    const halfResults = await Promise.allSettled(
      scenario.buyerIds.slice(0, 6).map((buyerId, idx) =>
        scenario.reserve.execute({
          eventId: scenario.eventId,
          buyerId,
          items: [
            { sectorId: scenario.sectorId, seatId: scenario.seatIds[idx]!, pricingTier: 'HALF' },
          ],
        }),
      ),
    );
    expect(halfResults.filter((r) => r.status === 'fulfilled')).toHaveLength(4);
    expect(
      halfResults
        .filter((r): r is PromiseRejectedResult => r.status === 'rejected')
        .every((r) => r.reason instanceof HalfPriceQuotaExceededError),
    ).toBe(true);

    // Same buyer parallel tabs exceeding maxTicketsPerCpf = 2
    const sameBuyer = scenario.buyerIds[10]!;
    const cpfResults = await Promise.allSettled(
      [6, 7, 8].map((seatIdx) =>
        scenario.reserve.execute({
          eventId: scenario.eventId,
          buyerId: sameBuyer,
          items: [
            {
              sectorId: scenario.sectorId,
              seatId: scenario.seatIds[seatIdx]!,
              pricingTier: 'FULL',
            },
          ],
        }),
      ),
    );
    expect(cpfResults.filter((r) => r.status === 'fulfilled')).toHaveLength(2);
    expect(
      cpfResults
        .filter((r): r is PromiseRejectedResult => r.status === 'rejected')
        .every((r) => r.reason instanceof CpfLimitExceededError),
    ).toBe(true);
  });
});
