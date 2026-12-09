import express, { type Request, type Response, type Router } from 'express';
import { z } from 'zod';
import type { ProcessPaymentWebhookUseCase } from '@/modules/payments/application/use-cases/ProcessPaymentWebhookUseCase.js';
import { DomainError } from '@/shared/domain/DomainError.js';
import { verifyWebhookSignature } from '@/shared/infrastructure/crypto/hmac.js';

const webhookPayloadSchema = z.object({
  externalId: z.string().trim().min(1),
  status: z.enum(['APPROVED', 'FAILED']),
  failureReason: z.string().trim().max(500).nullable().optional(),
  occurredAt: z.coerce.date().optional(),
});

export interface ICreatePaymentsWebhookRouterDeps {
  webhookSecret: string;
  processPaymentWebhook: ProcessPaymentWebhookUseCase;
}

export function createPaymentsWebhookRouter(deps: ICreatePaymentsWebhookRouterDeps): Router {
  const router = express.Router();

  router.post(
    '/payments',
    express.raw({ type: 'application/json', limit: '64kb' }),
    async (req: Request, res: Response): Promise<void> => {
      const rawBody = Buffer.isBuffer(req.body)
        ? req.body
        : Buffer.from(typeof req.body === 'string' ? req.body : JSON.stringify(req.body ?? {}));

      const signatureHeader = req.header('x-webhook-signature');
      if (!verifyWebhookSignature(rawBody, signatureHeader, deps.webhookSecret)) {
        res.status(401).json({
          code: 'INVALID_WEBHOOK_SIGNATURE',
          message: 'Assinatura HMAC do webhook inválida.',
        });
        return;
      }

      let decodedJson: unknown;
      try {
        decodedJson = JSON.parse(rawBody.toString('utf8'));
      } catch {
        res.status(400).json({
          code: 'BAD_USER_INPUT',
          message: 'Corpo JSON do webhook inválido.',
        });
        return;
      }

      const parsed = webhookPayloadSchema.safeParse(decodedJson);
      if (!parsed.success) {
        res.status(400).json({
          code: 'BAD_USER_INPUT',
          message: 'Payload do webhook inválido.',
          fields: parsed.error.issues.map((issue) => ({
            path: issue.path.join('.'),
            message: issue.message,
          })),
        });
        return;
      }

      try {
        const result = await deps.processPaymentWebhook.execute({
          externalId: parsed.data.externalId,
          status: parsed.data.status,
          failureReason: parsed.data.failureReason ?? null,
          occurredAt: parsed.data.occurredAt,
        });
        res.status(200).json(result);
      } catch (error: unknown) {
        if (error instanceof DomainError) {
          res.status(error.httpStatus).json({
            code: error.code,
            message: error.message,
            ...(error.details ? { details: error.details } : {}),
          });
          return;
        }
        res.status(500).json({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Erro interno ao processar webhook de pagamento.',
        });
      }
    },
  );

  return router;
}
