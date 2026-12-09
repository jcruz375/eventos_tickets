import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import express from 'express';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import type { IPaymentsTicketingPort } from '@/modules/payments/application/ports/IPaymentsTicketingPort.js';
import { InMemoryPaymentRepository } from '@/modules/payments/application/testing/InMemoryPaymentRepository.js';
import { ProcessPaymentWebhookUseCase } from '@/modules/payments/application/use-cases/ProcessPaymentWebhookUseCase.js';
import { Payment } from '@/modules/payments/domain/entities/Payment.js';
import { createPaymentsWebhookRouter } from '@/modules/payments/presentation/rest/paymentsWebhookRouter.js';
import type { ITransactionContext, IUnitOfWork } from '@/shared/application/IUnitOfWork.js';
import { InMemoryOutboxRepository } from '@/shared/application/testing/InMemoryOutboxRepository.js';
import { SystemClock } from '@/shared/infrastructure/clock/SystemClock.js';
import { signWebhookPayload } from '@/shared/infrastructure/crypto/hmac.js';

const NOOP_UOW: IUnitOfWork = {
  run: async <TResult>(work: (tx: ITransactionContext) => Promise<TResult>): Promise<TResult> =>
    work({ client: {} }),
};

describe('POST /webhooks/payments', () => {
  const webhookSecret = 'test-webhook-secret-123456';
  let server: Server;
  let baseUrl: string;
  let paymentRepository: InMemoryPaymentRepository;
  let outboxRepository: InMemoryOutboxRepository;
  let confirmSpy: ReturnType<typeof vi.fn>;
  let releaseLocksSpy: ReturnType<typeof vi.fn>;

  beforeAll(async () => {
    paymentRepository = new InMemoryPaymentRepository();
    outboxRepository = new InMemoryOutboxRepository();
    confirmSpy = vi.fn(async () => ({
      issuedTicketCount: 2,
      seatIds: ['seat-1', 'seat-2'],
      buyerId: 'buyer-1',
    }));
    releaseLocksSpy = vi.fn(async () => undefined);

    const ticketingPort: IPaymentsTicketingPort = {
      getOrderForCheckout: async () => null,
      confirmOrderPaymentAndIssueTickets: confirmSpy,
      releaseSeatLocks: releaseLocksSpy,
      validateOrderForRefund: async () => {
        throw new Error('not used');
      },
      executePaidOrderRefund: async () => {
        throw new Error('not used');
      },
    };

    const useCase = new ProcessPaymentWebhookUseCase(
      paymentRepository,
      ticketingPort,
      outboxRepository,
      NOOP_UOW,
      new SystemClock(),
    );

    const app = express();
    app.use(
      '/webhooks',
      createPaymentsWebhookRouter({
        webhookSecret,
        processPaymentWebhook: useCase,
      }),
    );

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

  it('returns 401 when signature is missing or invalid', async () => {
    const rawBody = JSON.stringify({ externalId: 'gw_missing', status: 'APPROVED' });

    const missing = await fetch(`${baseUrl}/webhooks/payments`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: rawBody,
    });
    expect(missing.status).toBe(401);

    const invalid = await fetch(`${baseUrl}/webhooks/payments`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-webhook-signature': 'sha256=deadbeef',
      },
      body: rawBody,
    });
    expect(invalid.status).toBe(401);
  });

  it('is idempotent when the same APPROVED webhook is delivered 3 times', async () => {
    const payment = Payment.create({
      orderId: 'order-1',
      method: 'PIX',
      amountCents: 15000,
      now: new Date(),
    });
    payment.attachExternalCharge('gw_idem_1', {}, new Date());
    await paymentRepository.save(payment);

    const rawBody = JSON.stringify({ externalId: 'gw_idem_1', status: 'APPROVED' });
    const signature = signWebhookPayload(rawBody, webhookSecret);

    const responses = [];
    for (let i = 0; i < 3; i += 1) {
      const res = await fetch(`${baseUrl}/webhooks/payments`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-webhook-signature': signature,
        },
        body: rawBody,
      });
      responses.push({ status: res.status, body: (await res.json()) as Record<string, unknown> });
    }

    expect(responses[0]?.status).toBe(200);
    expect(responses[0]?.body.idempotentReplay).toBe(false);
    expect(responses[0]?.body.issuedTicketCount).toBe(2);

    expect(responses[1]?.status).toBe(200);
    expect(responses[1]?.body.idempotentReplay).toBe(true);
    expect(responses[1]?.body.issuedTicketCount).toBe(0);

    expect(responses[2]?.status).toBe(200);
    expect(responses[2]?.body.idempotentReplay).toBe(true);
    expect(confirmSpy).toHaveBeenCalledTimes(1);
    expect(releaseLocksSpy).toHaveBeenCalledTimes(1);
  });

  it('records payment.failed outbox event when status is FAILED', async () => {
    const payment = Payment.create({
      orderId: 'order-2',
      method: 'CARD',
      amountCents: 18000,
      now: new Date(),
    });
    payment.attachExternalCharge('gw_fail_1', {}, new Date());
    await paymentRepository.save(payment);

    const rawBody = JSON.stringify({
      externalId: 'gw_fail_1',
      status: 'FAILED',
      failureReason: 'Saldo insuficiente',
    });
    const signature = signWebhookPayload(rawBody, webhookSecret);

    const res = await fetch(`${baseUrl}/webhooks/payments`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-webhook-signature': signature,
      },
      body: rawBody,
    });

    expect(res.status).toBe(200);
    const updated = await paymentRepository.findById(payment.id);
    expect(updated?.status).toBe('FAILED');
    expect(updated?.failureReason).toBe('Saldo insuficiente');
    expect(outboxRepository.records.some((e) => e.eventType === 'payment.failed')).toBe(true);
  });
});
