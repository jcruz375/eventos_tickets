import pino from 'pino';
import { env } from '@/shared/config/env.js';

export const logger = pino({
  level: env.NODE_ENV === 'test' ? 'silent' : 'info',
  redact: {
    paths: [
      '*.password',
      '*.cpf',
      '*.authorization',
      '*.cookie',
      '*.refreshToken',
      '*.totpSecret',
      '*.cardNumber',
      '*.cvv',
    ],
    censor: '[REDACTED]',
  },
});
