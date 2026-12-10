import { createHmac } from 'node:crypto';
import { trace } from '@opentelemetry/api';
import pino, { type DestinationStream, type Logger } from 'pino';

export const LGPD_REDACT_PATHS = [
  'password',
  'cpf',
  'authorization',
  'cookie',
  'refreshToken',
  'totpSecret',
  'cardNumber',
  'cvv',
  '*.password',
  '*.cpf',
  '*.authorization',
  '*.cookie',
  '*.refreshToken',
  '*.totpSecret',
  '*.cardNumber',
  '*.cvv',
];

export function hashCpf(cpf: string, pepper: string): string {
  const normalized = cpf.replace(/\D/g, '');
  return createHmac('sha256', pepper).update(normalized).digest('hex');
}

export function maskCpf(cpf: string): string {
  const digits = cpf.replace(/\D/g, '');
  if (digits.length !== 11) {
    return '***.***.***-**';
  }
  return `***.${digits.slice(3, 6)}.${digits.slice(6, 9)}-**`;
}

export function createLgpdLogger(destination?: DestinationStream): Logger {
  return pino(
    {
      level: process.env.LOG_LEVEL ?? 'info',
      redact: {
        paths: LGPD_REDACT_PATHS,
        censor: '[REDACTED]',
      },
      mixin() {
        const span = trace.getActiveSpan();
        const spanContext = span?.spanContext();
        return spanContext ? { traceId: spanContext.traceId, spanId: spanContext.spanId } : {};
      },
    },
    destination,
  );
}
