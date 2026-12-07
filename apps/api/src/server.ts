import { createApp } from '@/app.js';
import { env } from '@/shared/config/env.js';
import { logger } from '@/shared/infrastructure/logger/logger.js';

const app = createApp();

app.listen(env.API_PORT, (): void => {
  logger.info(
    { port: env.API_PORT, env: env.NODE_ENV },
    'eventos-api listening',
  );
});
