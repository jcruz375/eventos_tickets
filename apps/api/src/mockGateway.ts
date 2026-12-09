import { createMockGatewayApp } from '@/mock-gateway/createMockGatewayApp.js';
import { env } from '@/shared/config/env.js';
import { logger } from '@/shared/infrastructure/logger/logger.js';

const app = createMockGatewayApp({
  webhookUrl: env.MOCK_GATEWAY_WEBHOOK_URL,
  webhookSecret: env.PAYMENT_WEBHOOK_SECRET,
  delayMs: env.MOCK_GATEWAY_DELAY_MS,
});

app.listen(env.MOCK_GATEWAY_PORT, () => {
  logger.info(
    { port: env.MOCK_GATEWAY_PORT, webhookUrl: env.MOCK_GATEWAY_WEBHOOK_URL },
    'eventos-mock-gateway listening',
  );
});
