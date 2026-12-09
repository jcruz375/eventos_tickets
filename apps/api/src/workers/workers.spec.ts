import { describe, expect, it } from 'vitest';
import { TicketBatch } from '@/modules/catalog/domain/entities/TicketBatch.js';
import { makeTicketingHarness } from '@/modules/ticketing/application/testing/makeTicketingHarness.js';
import { InMemoryMessageBroker } from '@/shared/infrastructure/messaging/InMemoryMessageBroker.js';
import { QUEUES, ROUTING_KEYS } from '@/shared/infrastructure/messaging/topology.js';
import { BatchWindowSchedulerWorker } from '@/workers/BatchWindowSchedulerWorker.js';
import { EmailNotificationConsumer } from '@/workers/EmailNotificationConsumer.js';
import { OutboxRelayWorker } from '@/workers/OutboxRelayWorker.js';
import { InMemoryEmailSender } from '@/shared/infrastructure/email/InMemoryEmailSender.js';
import { ReservationExpireConsumer } from '@/workers/ReservationExpireConsumer.js';
import { ReservationSweeperWorker } from '@/workers/ReservationSweeperWorker.js';

const NOOP_LOGGER = {
  info: (): void => undefined,
  warn: (): void => undefined,
};

describe('Sprint 3 workers pipeline', () => {
  it('relays reservation.created to delay queue and expires order via consumer after TTL', async () => {
    const h = makeTicketingHarness();
    const buyer = h.seedBuyer('22222222-2222-4222-8222-222222222222');
    const seeded = await h.seedPublishedEvent({ reservationTtlSeconds: 600 });

    const order = await h.reserveSeats.execute({
      eventId: seeded.event.id,
      buyerId: buyer.id,
      items: [
        { sectorId: seeded.seatedSector.id, seatId: seeded.seats[0]!.id, pricingTier: 'HALF' },
      ],
    });

    const broker = new InMemoryMessageBroker();
    const outboxRelay = new OutboxRelayWorker(
      h.outboxRepository,
      h.unitOfWork,
      broker,
      NOOP_LOGGER,
      h.clock,
    );
    const expireConsumer = new ReservationExpireConsumer(broker, h.releaseExpired, NOOP_LOGGER);
    await expireConsumer.register();

    const relayed = await outboxRelay.runOnce();
    expect(relayed).toBe(1);
    expect(broker.delayedQueue).toHaveLength(1);
    expect(h.outboxRepository.records[0]?.status).toBe('PUBLISHED');

    // Advance clock past 600s and flush delayed message
    h.clock.advanceSeconds(601);
    const flushed = await broker.flushDueDelayedMessages();
    expect(flushed).toBe(1);

    const expiredOrder = await h.orderRepository.findById(order.id);
    expect(expiredOrder?.status).toBe('EXPIRED');
    expect(h.seatLockService.isLocked(seeded.seats[0]!.id)).toBe(false);

    const seats = await h.seatRepository.findBySectorId(seeded.seatedSector.id);
    expect(seats[0]?.status).toBe('AVAILABLE');

    const batches = await h.batchRepository.findBySectorId(seeded.seatedSector.id);
    expect(batches[0]?.reservedCount).toBe(0);
  });

  it('expires overdue reservations via ReservationSweeperWorker even without RabbitMQ', async () => {
    const h = makeTicketingHarness();
    const buyer = h.seedBuyer('22222222-2222-4222-8222-222222222222');
    const seeded = await h.seedPublishedEvent({ reservationTtlSeconds: 120 });

    const order = await h.reserveSeats.execute({
      eventId: seeded.event.id,
      buyerId: buyer.id,
      items: [
        { sectorId: seeded.seatedSector.id, seatId: seeded.seats[0]!.id, pricingTier: 'FULL' },
      ],
    });

    const sweeper = new ReservationSweeperWorker(
      h.orderRepository,
      h.releaseExpired,
      h.unitOfWork,
      NOOP_LOGGER,
      h.clock,
    );

    expect(await sweeper.runOnce()).toBe(0);

    h.clock.advanceSeconds(121);
    expect(await sweeper.runOnce()).toBe(1);

    const expiredOrder = await h.orderRepository.findById(order.id);
    expect(expiredOrder?.status).toBe('EXPIRED');
  });

  it('activates and closes ticket batches based on startsAt/endsAt in BatchWindowSchedulerWorker', async () => {
    const h = makeTicketingHarness();
    const seeded = await h.seedPublishedEvent();

    const scheduledBatch = TicketBatch.create({
      sectorId: seeded.gaSector.id,
      name: 'Lote Agendado',
      sortOrder: 2,
      priceCents: 9000,
      capacity: 10,
      startsAt: new Date('2026-06-01T12:30:00.000Z'),
      endsAt: new Date('2026-06-01T13:00:00.000Z'),
    });
    await h.batchRepository.save(scheduledBatch);

    const scheduler = new BatchWindowSchedulerWorker(h.catalogModule.facade, NOOP_LOGGER, h.clock);

    expect(await scheduler.runOnce()).toEqual({ activatedCount: 0, closedCount: 0 });

    h.clock.advanceSeconds(31 * 60);
    expect(await scheduler.runOnce()).toEqual({ activatedCount: 1, closedCount: 0 });
    expect((await h.batchRepository.findById(scheduledBatch.id))?.status).toBe('ACTIVE');

    h.clock.advanceSeconds(35 * 60);
    expect(await scheduler.runOnce()).toEqual({ activatedCount: 0, closedCount: 1 });
    expect((await h.batchRepository.findById(scheduledBatch.id))?.status).toBe('CLOSED');
  });

  it('routes invalid expiration messages to DLQ', async () => {
    const h = makeTicketingHarness();
    const broker = new InMemoryMessageBroker();
    const consumer = new ReservationExpireConsumer(broker, h.releaseExpired, NOOP_LOGGER);

    let nacked = false;
    await consumer.handleMessage({
      messageId: 'bad-1',
      routingKey: ROUTING_KEYS.RESERVATION_EXPIRE_CHECK,
      payload: {},
      headers: {},
      ack: () => undefined,
      nack: (requeue) => {
        if (!requeue) {
          nacked = true;
          broker.deadLetterQueue.push({
            messageId: 'bad-1',
            routingKey: QUEUES.RESERVATIONS_EXPIRE,
            payload: {},
            headers: {},
          });
        }
      },
    });

    expect(nacked).toBe(true);
    expect(broker.deadLetterQueue).toHaveLength(1);
  });

  it('delivers ticket.issued and order.refunded emails via EmailNotificationConsumer', async () => {
    const broker = new InMemoryMessageBroker();
    const emailSender = new InMemoryEmailSender();
    const consumer = new EmailNotificationConsumer(broker, emailSender, NOOP_LOGGER);

    let ackCount = 0;
    await consumer.handleMessage({
      messageId: 'mail-1',
      routingKey: ROUTING_KEYS.TICKET_ISSUED,
      payload: {
        orderId: 'order-10',
        eventTitle: 'Festival Rock',
        buyerName: 'Ana',
        buyerEmail: 'ana@example.com',
        ticketCount: 2,
        totalCents: 20000,
      },
      headers: {},
      ack: () => {
        ackCount += 1;
      },
      nack: () => undefined,
    });

    await consumer.handleMessage({
      messageId: 'mail-2',
      routingKey: ROUTING_KEYS.ORDER_REFUNDED,
      payload: {
        orderId: 'order-10',
        eventTitle: 'Festival Rock',
        buyerName: 'Ana',
        buyerEmail: 'ana@example.com',
        totalCents: 20000,
        reason: 'Evento remarcado',
      },
      headers: {},
      ack: () => {
        ackCount += 1;
      },
      nack: () => undefined,
    });

    expect(ackCount).toBe(2);
    expect(emailSender.sent).toHaveLength(2);
    expect(emailSender.sent[0]?.subject).toContain('Ingressos confirmados');
    expect(emailSender.sent[1]?.subject).toContain('Pedido estornado');
  });
});
