import { createApp } from '@/app.js';
import { createCatalogModule } from '@/modules/catalog/index.js';
import { createIdentityModule } from '@/modules/identity/index.js';
import { createTicketingModule } from '@/modules/ticketing/index.js';
import { env, isAutoMigrate } from '@/shared/config/env.js';
import { runMigrations } from '@/shared/infrastructure/database/migrate.js';
import { logger } from '@/shared/infrastructure/logger/logger.js';

async function bootstrap(): Promise<void> {
  if (isAutoMigrate) {
    await runMigrations(env.DATABASE_URL);
    logger.info('Database migrations verified');
  }

  const identityModule = createIdentityModule();
  const catalogModule = createCatalogModule(identityModule.facade);
  const ticketingModule = createTicketingModule({
    catalogPort: catalogModule.facade,
    identityPort: identityModule.facade,
  });
  const app = createApp({ identityModule, catalogModule, ticketingModule });

  const server = app.listen(env.API_PORT, (): void => {
    logger.info({ port: env.API_PORT, env: env.NODE_ENV }, 'eventos-api listening');
  });

  let isShuttingDown = false;
  const shutdown = (): void => {
    if (isShuttingDown) {
      return;
    }
    isShuttingDown = true;
    server.closeIdleConnections();
    server.close((): void => {
      Promise.all([identityModule.dispose(), catalogModule.dispose(), ticketingModule.dispose()])
        .catch((error: unknown): void => {
          logger.error({ err: error }, 'Failed to dispose modules');
        })
        .finally((): void => {
          process.exit(0);
        });
    });
  };

  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
}

bootstrap().catch((error: unknown): void => {
  logger.error({ err: error }, 'Failed to bootstrap eventos-api');
  process.exit(1);
});
