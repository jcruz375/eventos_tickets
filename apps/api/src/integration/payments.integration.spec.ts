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
import { FakePaymentGateway } from '@/modules/payments/application/testing/FakePaymentGateway.js';
import { CancelAndRefundOrderUseCase } from '@/modules/payments/application/use-cases/CancelAndRefundOrderUseCase.js';
import { ProcessPaymentWebhookUseCase } from '@/modules/payments/application/use-cases/ProcessPaymentWebhookUseCase.js';
import { StartCheckoutUseCase } from '@/modules/payments/application/use-cases/StartCheckoutUseCase.js';
import { DrizzlePaymentRepository } from '@/modules/payments/infrastructure/persistence/DrizzlePaymentRepository.js';
import { payments } from '@/modules/payments/infrastructure/persistence/schema.js';
import { ReserveSeatsUseCase } from '@/modules/ticketing/application/use-cases/ReserveSeatsUseCase.js';
import { createTicketingModuleWithDeps } from '@/modules/ticketing/index.js';
import { RedisSeatLockService } from '@/modules/ticketing/infrastructure/cache/RedisSeatLockService.js';
import { AesTotpSecretProtector } from '@/modules/ticketing/infrastructure/crypto/AesTotpSecretProtector.js';
import { DrizzleEventCpfQuotaRepository } from '@/modules/ticketing/infrastructure/persistence/DrizzleEventCpfQuotaRepository.js';
import { DrizzleOrderRepository } from '@/modules/ticketing/infrastructure/persistence/DrizzleOrderRepository.js';
import { DrizzleTicketRepository } from '@/modules/ticketing/infrastructure/persistence/DrizzleTicketRepository.js';
import {
  eventCpfQuotas,
  orderItems,
  orders,
  tickets,
} from '@/modules/ticketing/infrastructure/persistence/schema.js';
import { env } from '@/shared/config/env.js';
import { createRedisClient } from '@/shared/infrastructure/cache/redis.js';
import { RedisIdempotencyStore } from '@/shared/infrastructure/cache/RedisIdempotencyStore.js';
import { RedisRateLimiter } from '@/shared/infrastructure/cache/RedisRateLimiter.js';
import { SystemClock } from '@/shared/infrastructure/clock/SystemClock.js';
import { createDb, createDbPool, type TDrizzleDb } from '@/shared/infrastructure/database/db.js';
import { DrizzleUnitOfWork } from '@/shared/infrastructure/database/DrizzleUnitOfWork.js';
import { runMigrations } from '@/shared/infrastructure/database/migrate.js';
import { DrizzleOutboxRepository } from '@/shared/infrastructure/persistence/DrizzleOutboxRepository.js';
import { outboxEvents } from '@/shared/infrastructure/persistence/schema.js';

describe('payments, ticket issuance & refund integration (Postgres + Redis reais)', () => {
  let pool: Pool;
  let db: TDrizzleDb;
  let redis: Redis;
  const createdEventIds: string[] = [];
  const createdUserIds: string[] = [];

  beforeAll(async () => {
    await runMigrations(env.DATABASE_URL);
    pool = createDbPool(env.DATABASE_URL);
    db = createDb(pool);
    redis = createRedisClient(env.REDIS_URL);
  });

  afterAll(async () => {
    if (createdEventIds.length > 0) {
      await db.delete(tickets).where(inArray(tickets.eventId, createdEventIds));
      const orderIdsQuery = db
        .select({ id: orders.id })
        .from(orders)
        .where(inArray(orders.eventId, createdEventIds));
      await db.delete(payments).where(inArray(payments.orderId, orderIdsQuery));
      await db.delete(orderItems).where(inArray(orderItems.orderId, orderIdsQuery));
      await db.delete(orders).where(inArray(orders.eventId, createdEventIds));
      await db.delete(eventCpfQuotas).where(inArray(eventCpfQuotas.eventId, createdEventIds));
      await db.delete(events).where(inArray(events.id, createdEventIds));
      await db.delete(outboxEvents).where(eq(outboxEvents.aggregateType, 'Order'));
    }
    if (createdUserIds.length > 0) {
      await db.delete(users).where(inArray(users.id, createdUserIds));
    }
    await redis.quit();
    await pool.end();
  });

  it('persists 1 ticket set on 3x webhook replay and releases seat on organizer refund', async () => {
    const unitOfWork = new DrizzleUnitOfWork(db);
    const clock = new SystemClock();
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

    const buyerId = randomUUID();
    const organizerId = randomUUID();
    const buyer = User.reconstitute(
      {
        name: 'Buyer Integration',
        email: Email.create(`it-pay-${buyerId}@example.com`),
        cpfEncrypted: 'enc',
        cpfHash: `hash-${buyerId}`,
        cpfMasked: '***.000.000-**',
        passwordHash: 'argon2id-stub',
        role: 'BUYER',
        createdAt: new Date(),
      },
      buyerId,
    );
    await userRepository.save(buyer);
    createdUserIds.push(buyerId);

    const event = Event.create({
      organizerId,
      title: `Evento Pay ${randomUUID().slice(0, 6)}`,
      venueName: 'Arena Pay',
      salesOpenAt: new Date(Date.now() - 60_000),
      startsAt: new Date(Date.now() + 86_400_000),
    });
    event.publish();
    await eventRepository.save(event);
    createdEventIds.push(event.id);

    const sector = Sector.create({
      eventId: event.id,
      name: 'VIP',
      kind: 'SEATED',
      capacity: 1,
      halfPriceRatio: 0.4,
      svgShape: { kind: 'RECT', x: 0, y: 0, width: 100, height: 100 },
    });
    await sectorRepository.save(sector);

    const seat = Seat.create({
      sectorId: sector.id,
      rowLabel: 'A',
      colNumber: 1,
      isBlocked: false,
    });
    await seatRepository.replaceSectorSeats(sector.id, [seat]);

    const batch = TicketBatch.create({
      sectorId: sector.id,
      name: 'Lote 1',
      sortOrder: 1,
      priceCents: 15000,
      capacity: 1,
    });
    await batchRepository.save(batch);

    const orderRepository = new DrizzleOrderRepository(db);
    const ticketRepository = new DrizzleTicketRepository(db);
    const cpfQuotaRepository = new DrizzleEventCpfQuotaRepository(db);
    const outboxRepository = new DrizzleOutboxRepository(db);
    const seatLockService = new RedisSeatLockService(redis);
    const identityPort = {
      findUserIdentityById: async (id: string) => {
        const u = await userRepository.findById(id);
        return u
          ? {
              id: u.id,
              name: u.name,
              email: u.email.value,
              cpfHash: u.cpfHash,
              cpfMasked: u.cpfMasked,
            }
          : null;
      },
    };

    const ticketingModule = createTicketingModuleWithDeps({
      orderRepository,
      ticketRepository,
      cpfQuotaRepository,
      catalogPort: catalogModule.facade,
      identityPort,
      seatLockService,
      totpSecretProtector: new AesTotpSecretProtector(env.TOTP_ENCRYPTION_KEY),
      outboxRepository,
      idempotencyStore: new RedisIdempotencyStore(redis),
      rateLimiter: new RedisRateLimiter(redis, clock),
      unitOfWork,
      clock,
    });

    const reserve = new ReserveSeatsUseCase(
      orderRepository,
      cpfQuotaRepository,
      catalogModule.facade,
      identityPort,
      seatLockService,
      outboxRepository,
      unitOfWork,
      clock,
    );
    const order = await reserve.execute({
      eventId: event.id,
      buyerId,
      items: [{ sectorId: sector.id, seatId: seat.id, pricingTier: 'FULL' }],
    });

    const paymentRepository = new DrizzlePaymentRepository(db);
    const gateway = new FakePaymentGateway();
    const startCheckout = new StartCheckoutUseCase(
      paymentRepository,
      gateway,
      ticketingModule.facade,
      clock,
    );
    const webhook = new ProcessPaymentWebhookUseCase(
      paymentRepository,
      ticketingModule.facade,
      outboxRepository,
      unitOfWork,
      clock,
    );
    const refund = new CancelAndRefundOrderUseCase(
      paymentRepository,
      gateway,
      ticketingModule.facade,
      unitOfWork,
      clock,
    );

    const payment = await startCheckout.execute({ orderId: order.id, buyerId, method: 'PIX' });
    await webhook.execute({ externalId: payment.externalId!, status: 'APPROVED' });
    await webhook.execute({ externalId: payment.externalId!, status: 'APPROVED' });
    await webhook.execute({ externalId: payment.externalId!, status: 'APPROVED' });

    const persistedTickets = await ticketRepository.findByOwnerId(buyerId);
    expect(persistedTickets).toHaveLength(1);
    expect(persistedTickets[0]?.status).toBe('ACTIVE');

    const refunded = await refund.execute({ orderId: order.id, organizerId, reason: 'Teste' });
    expect(refunded.status).toBe('REFUNDED');

    const reReserved = await reserve.execute({
      eventId: event.id,
      buyerId,
      items: [{ sectorId: sector.id, seatId: seat.id, pricingTier: 'FULL' }],
    });
    expect(reReserved.status).toBe('RESERVED');
  });
});
