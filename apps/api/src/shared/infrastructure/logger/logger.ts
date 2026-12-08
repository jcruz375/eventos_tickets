import pino, { type DestinationStream, type Logger } from 'pino';
import { env } from '@/shared/config/env.js';

const SENSITIVE_KEYS: readonly string[] = [
  'password',
  'cpf',
  'authorization',
  'cookie',
  'refreshToken',
  'accessToken',
  'totpSecret',
  'cardNumber',
  'cvv',
];

export const REDACT_PATHS: string[] = [
  ...SENSITIVE_KEYS,
  ...SENSITIVE_KEYS.map((key) => `*.${key}`),
  'req.headers.authorization',
  'req.headers.cookie',
];

export function createLogger(level: string, destination?: DestinationStream): Logger {
  return pino(
    {
      level,
      redact: { paths: REDACT_PATHS, censor: '[REDACTED]' },
    },
    destination,
  );
}

export const logger: Logger = createLogger(env.NODE_ENV === 'test' ? 'silent' : 'info');
