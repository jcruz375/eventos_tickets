import { randomUUID } from 'node:crypto';
import express, { type Express, type Request, type Response } from 'express';
import { z } from 'zod';
import { signWebhookPayload } from '@/shared/infrastructure/crypto/hmac.js';

const createChargeSchema = z.object({
  paymentId: z.string().min(1),
  orderId: z.string().min(1),
  method: z.enum(['PIX', 'CARD']),
  amountCents: z.number().int().nonnegative(),
  cardLast4: z.string().trim().length(4).nullable().optional(),
  cardBrand: z.string().trim().min(1).max(30).nullable().optional(),
  simulateFailure: z.boolean().optional(),
});

const refundChargeSchema = z.object({
  amountCents: z.number().int().nonnegative(),
  reason: z.string().nullable().optional(),
});

export interface IMockGatewayOptions {
  webhookUrl: string;
  webhookSecret: string;
  delayMs?: number;
  dispatchWebhook?: (url: string, rawBody: string, signature: string) => Promise<void>;
}

async function defaultDispatchWebhook(
  url: string,
  rawBody: string,
  signature: string,
): Promise<void> {
  await fetch(url, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-webhook-signature': signature,
    },
    body: rawBody,
  });
}

export function createMockGatewayApp(options: IMockGatewayOptions): Express {
  const app = express();
  app.use(express.json({ limit: '64kb' }));

  const delayMs = options.delayMs ?? 1500;
  const dispatch = options.dispatchWebhook ?? defaultDispatchWebhook;

  app.get('/health', (_req: Request, res: Response): void => {
    res.status(200).json({ status: 'ok', service: 'eventos-mock-gateway' });
  });

  app.post('/charges', (req: Request, res: Response): void => {
    const parsed = createChargeSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ code: 'BAD_USER_INPUT', message: 'Payload de cobrança inválido.' });
      return;
    }

    const externalId = `gw_${randomUUID()}`;
    const isFailure =
      parsed.data.simulateFailure === true ||
      (parsed.data.method === 'CARD' && parsed.data.cardLast4 === '0000');

    const responseBody =
      parsed.data.method === 'PIX'
        ? {
            externalId,
            pixCopyPaste: `00020126580014BR.GOV.BCB.PIX0136${externalId}5204000053039865802BR`,
            pixQrPayload: `PIX:${externalId}:${parsed.data.amountCents}`,
            cardLast4: null,
            cardBrand: null,
          }
        : {
            externalId,
            pixCopyPaste: null,
            pixQrPayload: null,
            cardLast4: parsed.data.cardLast4 ?? '4242',
            cardBrand: parsed.data.cardBrand ?? 'VISA',
          };

    res.status(202).json(responseBody);

    const webhookPayload = JSON.stringify({
      externalId,
      status: isFailure ? 'FAILED' : 'APPROVED',
      ...(isFailure ? { failureReason: 'Pagamento recusado pelo emissor simulado.' } : {}),
      occurredAt: new Date().toISOString(),
    });
    const signature = signWebhookPayload(webhookPayload, options.webhookSecret);

    setTimeout(() => {
      void dispatch(options.webhookUrl, webhookPayload, signature).catch(() => {
        // Best-effort async callback in mock gateway
      });
    }, delayMs);
  });

  app.post('/charges/:externalId/refund', (req: Request, res: Response): void => {
    const parsed = refundChargeSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ code: 'BAD_USER_INPUT', message: 'Payload de estorno inválido.' });
      return;
    }

    res.status(200).json({
      externalId: req.params.externalId,
      refundId: `re_${randomUUID()}`,
      status: 'REFUNDED',
    });
  });

  return app;
}
