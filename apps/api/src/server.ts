import { createApp } from '@/app.js';
import { createIdentityModule } from '@/modules/identity/index.js';
import { env } from '@/shared/config/env.js';
import { logger } from '@/shared/infrastructure/logger/logger.js';

const identityModule = createIdentityModule();
const app = createApp({ identityModule });

const server = app.listen(env.API_PORT, (): void => {
  logger.info({ port: env.API_PORT, env: env.NODE_ENV }, 'eventos-api listening');
});

const shutdown = (): void => {
  server.close((): void => {
    identityModule
      .dispose()
      .catch((error: unknown): void => {
        logger.error({ err: error }, 'Failed to dispose identity module');
      })
      .finally((): void => {
        process.exit(0);
      });
  });
};

process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
