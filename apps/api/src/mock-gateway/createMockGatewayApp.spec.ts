import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { createMockGatewayApp } from '@/mock-gateway/createMockGatewayApp.js';
import { verifyWebhookSignature } from '@/shared/infrastructure/crypto/hmac.js';

describe('Mock Payment Gateway', () => {
  let server: Server;
  let baseUrl: string;
  const dispatched: Array<{ url: string; rawBody: string; signature: string }> = [];
  const secret = 'mock-gateway-secret-123456';

  beforeAll(async () => {
    const app = createMockGatewayApp({
      webhookUrl: 'http://127.0.0.1:4000/webhooks/payments',
      webhookSecret: secret,
      delayMs: 10,
      dispatchWebhook: vi.fn(async (url: string, rawBody: string, signature: string) => {
        dispatched.push({ url, rawBody, signature });
      }),
    });

    await new Promise<void>((resolve) => {
      server = app.listen(0, () => {
        baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
        resolve();
      });
    });
  });

  afterAll(async () => {
    await new Promise<void>((resolve) => {
      server.close(() => resolve());
    });
  });

  it('creates PIX charge with 202 and dispatches signed APPROVED webhook', async () => {
    const res = await fetch(`${baseUrl}/charges`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        paymentId: 'pay-1',
        orderId: 'order-1',
        method: 'PIX',
        amountCents: 12000,
      }),
    });

    expect(res.status).toBe(202);
    const body = (await res.json()) as {
      externalId: string;
      pixCopyPaste: string | null;
      pixQrPayload: string | null;
    };
    expect(body.externalId).toMatch(/^gw_/);
    expect(body.pixCopyPaste).toContain(body.externalId);
    expect(body.pixQrPayload).toContain('12000');

    await new Promise((resolve) => setTimeout(resolve, 40));

    const last = dispatched.at(-1);
    expect(last).toBeDefined();
    expect(verifyWebhookSignature(last!.rawBody, last!.signature, secret)).toBe(true);
    const parsed = JSON.parse(last!.rawBody) as { externalId: string; status: string };
    expect(parsed.externalId).toBe(body.externalId);
    expect(parsed.status).toBe('APPROVED');
  });

  it('dispatches FAILED webhook when cardLast4 is 0000 and supports refund', async () => {
    const res = await fetch(`${baseUrl}/charges`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        paymentId: 'pay-2',
        orderId: 'order-2',
        method: 'CARD',
        amountCents: 12000,
        cardLast4: '0000',
        cardBrand: 'MASTERCARD',
      }),
    });
    expect(res.status).toBe(202);
    const charge = (await res.json()) as { externalId: string };

    await new Promise((resolve) => setTimeout(resolve, 40));

    const last = dispatched.at(-1);
    const parsed = JSON.parse(last!.rawBody) as { status: string; failureReason?: string };
    expect(parsed.status).toBe('FAILED');
    expect(parsed.failureReason).toBeTruthy();

    const refundRes = await fetch(`${baseUrl}/charges/${charge.externalId}/refund`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ amountCents: 12000, reason: 'Cancelamento' }),
    });
    expect(refundRes.status).toBe(200);
    const refundBody = (await refundRes.json()) as { status: string };
    expect(refundBody.status).toBe('REFUNDED');
  });
});
