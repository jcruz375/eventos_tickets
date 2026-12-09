import { createCatalogModule } from '@/modules/catalog/index.js';
import { createIdentityModule } from '@/modules/identity/index.js';
import { createMonitoringModule } from '@/modules/monitoring/index.js';
import { createTicketingModule } from '@/modules/ticketing/index.js';
import { createWaitingRoomModule } from '@/modules/waiting-room/index.js';
import { env, isAutoMigrate } from '@/shared/config/env.js';
import { SystemClock } from '@/shared/infrastructure/clock/SystemClock.js';
import { runMigrations } from '@/shared/infrastructure/database/migrate.js';
import { logger } from '@/shared/infrastructure/logger/logger.js';
import { SmtpEmailSender } from '@/shared/infrastructure/email/SmtpEmailSender.js';
import { RabbitMqMessageBroker } from '@/shared/infrastructure/messaging/RabbitMqMessageBroker.js';
import { BatchWindowSchedulerWorker } from '@/workers/BatchWindowSchedulerWorker.js';
import { EmailNotificationConsumer } from '@/workers/EmailNotificationConsumer.js';
import { OutboxRelayWorker } from '@/workers/OutboxRelayWorker.js';
import { QueueAdmissionWorker } from '@/workers/QueueAdmissionWorker.js';
import { RealtimeMetricsConsumer } from '@/workers/RealtimeMetricsConsumer.js';
import { ReservationExpireConsumer } from '@/workers/ReservationExpireConsumer.js';
import { ReservationSweeperWorker } from '@/workers/ReservationSweeperWorker.js';

async function bootstrapWorker(): Promise<void> {
  if (isAutoMigrate) {
    await runMigrations(env.DATABASE_URL);
  }

  const clock = new SystemClock();
  const identityModule = createIdentityModule();
  const catalogModule = createCatalogModule(identityModule.facade);
  const ticketingModule = createTicketingModule({
    catalogPort: catalogModule.facade,
    identityPort: identityModule.facade,
  });
  const waitingRoomModule = createWaitingRoomModule();
  const monitoringModule = createMonitoringModule();

  const messageBroker = new RabbitMqMessageBroker(env.RABBITMQ_URL);
  await messageBroker.connect();

  const workerLogger = {
    info: (data: Record<string, unknown>, message: string): void => {
      logger.info(data, message);
    },
    warn: (data: Record<string, unknown>, message: string): void => {
      logger.warn(data, message);
    },
  };

  const outboxRelay = new OutboxRelayWorker(
    ticketingModule.outboxRepository,
    ticketingModule.unitOfWork,
    messageBroker,
    workerLogger,
    clock,
  );
  const expireConsumer = new ReservationExpireConsumer(
    messageBroker,
    ticketingModule.releaseExpiredReservation,
    workerLogger,
  );
  const sweeper = new ReservationSweeperWorker(
    ticketingModule.orderRepository,
    ticketingModule.releaseExpiredReservation,
    ticketingModule.unitOfWork,
    workerLogger,
    clock,
  );
  const batchScheduler = new BatchWindowSchedulerWorker(catalogModule.facade, workerLogger, clock);
  const emailSender = new SmtpEmailSender({
    host: env.SMTP_HOST,
    port: env.SMTP_PORT,
    from: env.SMTP_FROM,
  });
  const emailConsumer = new EmailNotificationConsumer(messageBroker, emailSender, workerLogger);
  const realtimeMetricsConsumer = new RealtimeMetricsConsumer(
    messageBroker,
    monitoringModule.liveMetricsStore,
    waitingRoomModule.pubSub,
    workerLogger,
    async (eventId, buyerId) => {
      await Promise.all([
        waitingRoomModule.waitingRoomStore.removeActiveBuyer(eventId, buyerId),
        waitingRoomModule.waitingRoomStore.revokeQueuePass(eventId, buyerId),
      ]);
    },
  );
  const queueAdmission = new QueueAdmissionWorker(
    waitingRoomModule.waitingRoomStore,
    () => catalogModule.facade.listPublishedEventsForQueue(),
    {
      publishQueueUpdate: async (eventId, userId, payload) => {
        await waitingRoomModule.pubSub.publish(`queue:status:${eventId}:${userId}`, payload);
      },
    },
    workerLogger,
    clock,
  );

  await expireConsumer.register();
  await emailConsumer.register();
  await realtimeMetricsConsumer.register();
  outboxRelay.start();
  sweeper.start();
  batchScheduler.start();
  queueAdmission.start();

  logger.info(
    'eventos-worker running (outbox-relay, expire-consumer, email-consumer, sweeper, batch-scheduler)',
  );

  let isShuttingDown = false;
  const shutdown = (): void => {
    if (isShuttingDown) {
      return;
    }
    isShuttingDown = true;
    outboxRelay.stop();
    sweeper.stop();
    batchScheduler.stop();
    queueAdmission.stop();

    Promise.all([
      messageBroker.close(),
      monitoringModule.dispose(),
      waitingRoomModule.dispose(),
      ticketingModule.dispose(),
      catalogModule.dispose(),
      identityModule.dispose(),
    ])
      .catch((error: unknown) => {
        logger.error({ err: error }, 'Error shutting down eventos-worker');
      })
      .finally(() => {
        process.exit(0);
      });
  };

  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
}

bootstrapWorker().catch((error: unknown) => {
  logger.error({ err: error }, 'Failed to bootstrap eventos-worker');
  process.exit(1);
});
