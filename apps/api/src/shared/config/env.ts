import { resolve } from 'node:path';
import { config as loadDotenv } from 'dotenv';
import { z } from 'zod';

loadDotenv({ path: resolve(import.meta.dirname, '../../../../../.env') });
loadDotenv();

const HEX_KEY_PATTERN = /^[0-9a-fA-F]{64}$/;
const MIN_SECRET_LENGTH = 16;

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  API_PORT: z.coerce.number().int().positive().default(4000),
  CORS_ORIGIN: z.string().default('http://localhost:3000'),
  DATABASE_URL: z.string().default('postgresql://eventos:eventos_dev@localhost:5432/eventos'),
  REDIS_URL: z.string().default('redis://localhost:6379'),
  RABBITMQ_URL: z.string().default('amqp://eventos:eventos_dev@localhost:5672'),
  JWT_ACCESS_SECRET: z
    .string()
    .min(MIN_SECRET_LENGTH)
    .default('dev-access-secret-change-in-production'),
  JWT_REFRESH_SECRET: z
    .string()
    .min(MIN_SECRET_LENGTH)
    .default('dev-refresh-secret-change-in-production'),
  JWT_ACCESS_EXPIRES_IN: z.string().default('15m'),
  JWT_REFRESH_TTL_SECONDS: z.coerce.number().int().positive().default(604800),
  CPF_HASH_PEPPER: z.string().min(MIN_SECRET_LENGTH).default('dev-cpf-pepper-change-in-production'),
  CPF_ENCRYPTION_KEY: z
    .string()
    .regex(HEX_KEY_PATTERN)
    .default('0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef'),
  COOKIE_SECURE: z.enum(['true', 'false']).optional(),
  AUTO_MIGRATE: z.enum(['true', 'false']).optional(),
  MINIO_ENDPOINT: z.string().default('http://localhost:9000'),
  MINIO_PUBLIC_URL: z.string().default('http://localhost:9000'),
  MINIO_REGION: z.string().default('us-east-1'),
  MINIO_BUCKET: z.string().default('eventos-media'),
  MINIO_ROOT_USER: z.string().default('eventos_minio'),
  MINIO_ROOT_PASSWORD: z.string().default('eventos_minio_dev'),
  PAYMENT_WEBHOOK_SECRET: z
    .string()
    .min(MIN_SECRET_LENGTH)
    .default('dev-payment-webhook-secret-change-in-production'),
  MOCK_GATEWAY_URL: z.string().default('http://localhost:4010'),
  MOCK_GATEWAY_PORT: z.coerce.number().int().positive().default(4010),
  MOCK_GATEWAY_WEBHOOK_URL: z.string().default('http://localhost:4000/webhooks/payments'),
  MOCK_GATEWAY_DELAY_MS: z.coerce.number().int().nonnegative().default(1500),
  TOTP_ENCRYPTION_KEY: z
    .string()
    .regex(HEX_KEY_PATTERN)
    .default('fedcba9876543210fedcba9876543210fedcba9876543210fedcba9876543210'),
  SMTP_HOST: z.string().default('localhost'),
  SMTP_PORT: z.coerce.number().int().positive().default(1025),
  SMTP_FROM: z.string().default('no-reply@eventos.local'),
});

export type TEnv = z.infer<typeof envSchema>;

export const env: TEnv = envSchema.parse(process.env);

export const isCookieSecure: boolean = env.COOKIE_SECURE
  ? env.COOKIE_SECURE === 'true'
  : env.NODE_ENV === 'production';

export const isAutoMigrate: boolean = env.AUTO_MIGRATE
  ? env.AUTO_MIGRATE === 'true'
  : env.NODE_ENV !== 'test';
