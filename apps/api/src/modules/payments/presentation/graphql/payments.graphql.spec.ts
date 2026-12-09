import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '@/app.js';
import { makeInMemoryCatalogModule } from '@/modules/catalog/application/testing/makeInMemoryCatalogModule.js';
import { makeInMemoryIdentityModule } from '@/modules/identity/application/testing/makeInMemoryIdentityModule.js';
import { makeInMemoryPaymentsModule } from '@/modules/payments/application/testing/makeInMemoryPaymentsModule.js';
import { makeInMemoryTicketingModule } from '@/modules/ticketing/application/testing/makeInMemoryTicketingModule.js';
import { signWebhookPayload } from '@/shared/infrastructure/crypto/hmac.js';

async function gql<T>(
  baseUrl: string,
  query: string,
  variables: Record<string, unknown> = {},
  headers: Record<string, string> = {},
): Promise<{
  status: number;
  data?: T;
  errors?: Array<{ message: string; extensions?: { code?: string } }>;
}> {
  const res = await fetch(`${baseUrl}/graphql`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...headers },
    body: JSON.stringify({ query, variables }),
  });
  const body = (await res.json()) as {
    data?: T;
    errors?: Array<{ message: string; extensions?: { code?: string } }>;
  };
  return { status: res.status, ...body };
}

describe('Payments & Tickets GraphQL + Webhook flow', () => {
  const webhookSecret = 'test-webhook-secret-123456';
  let server: Server;
  let baseUrl: string;

  beforeAll(async () => {
    const identityModule = makeInMemoryIdentityModule();
    const catalogModule = makeInMemoryCatalogModule(identityModule.facade);
    const ticketingModule = makeInMemoryTicketingModule(
      catalogModule.facade,
      identityModule.facade,
    );
    const paymentsModule = makeInMemoryPaymentsModule(ticketingModule.facade, webhookSecret);

    const app = createApp({
      identityModule,
      catalogModule,
      ticketingModule,
      paymentsModule,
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

  it('executes reserve -> startCheckout -> 3x webhook -> myTickets -> eventOrders -> cancelAndRefundOrder', async () => {
    const orgReg = await gql<{ register: { accessToken: string } }>(
      baseUrl,
      `mutation($input: RegisterInput!) { register(input: $input) { accessToken } }`,
      {
        input: {
          name: 'Org Demo',
          email: 'org-pay@example.com',
          cpf: '52998224725',
          password: 'Password123!',
          role: 'ORGANIZER',
        },
      },
    );
    const orgToken = orgReg.data!.register.accessToken;

    const buyerReg = await gql<{ register: { accessToken: string } }>(
      baseUrl,
      `mutation($input: RegisterInput!) { register(input: $input) { accessToken } }`,
      {
        input: {
          name: 'Buyer Demo',
          email: 'buyer-pay@example.com',
          cpf: '11144477735',
          password: 'Password123!',
          role: 'BUYER',
        },
      },
    );
    const buyerToken = buyerReg.data!.register.accessToken;

    const eventRes = await gql<{ createEvent: { id: string } }>(
      baseUrl,
      `mutation($input: CreateEventInput!) { createEvent(input: $input) { id } }`,
      {
        input: {
          title: 'Show Teste',
          venueName: 'Arena',
          salesOpenAt: new Date(Date.now() - 60_000).toISOString(),
          startsAt: new Date(Date.now() + 86_400_000).toISOString(),
          maxTicketsPerCpf: 4,
          transferCutoffHours: 2,
          reservationTtlSeconds: 600,
          maxConcurrentBuyers: 100,
        },
      },
      { authorization: `Bearer ${orgToken}` },
    );
    const eventId = eventRes.data!.createEvent.id;

    const sectorRes = await gql<{ createSector: { id: string } }>(
      baseUrl,
      `mutation($input: CreateSectorInput!) { createSector(input: $input) { id } }`,
      {
        input: {
          eventId,
          name: 'Pista',
          kind: 'GENERAL_ADMISSION',
          capacity: 10,
          halfPriceRatio: 0.4,
          svgShape: { kind: 'RECT', x: 0, y: 0, width: 100, height: 100 },
        },
      },
      { authorization: `Bearer ${orgToken}` },
    );
    const sectorId = sectorRes.data!.createSector.id;

    await gql(
      baseUrl,
      `mutation($input: CreateTicketBatchInput!) { createTicketBatch(input: $input) { id } }`,
      {
        input: {
          sectorId,
          name: 'Lote 1',
          sortOrder: 1,
          priceCents: 10000,
          capacity: 10,
        },
      },
      { authorization: `Bearer ${orgToken}` },
    );
    await gql(
      baseUrl,
      `mutation($id: UUID!) { publishEvent(id: $id) { id status } }`,
      { id: eventId },
      { authorization: `Bearer ${orgToken}` },
    );

    const reserveRes = await gql<{ reserveTickets: { id: string } }>(
      baseUrl,
      `mutation($input: ReserveTicketsInput!) { reserveTickets(input: $input) { id } }`,
      { input: { eventId, items: [{ sectorId, pricingTier: 'FULL' }] } },
      { authorization: `Bearer ${buyerToken}`, 'idempotency-key': 'res-1' },
    );
    const orderId = reserveRes.data!.reserveTickets.id;

    const checkoutRes = await gql<{
      startCheckout: { id: string; externalId: string; status: string };
    }>(
      baseUrl,
      `mutation($input: StartCheckoutInput!) { startCheckout(input: $input) { id externalId status } }`,
      { input: { orderId, method: 'PIX' } },
      { authorization: `Bearer ${buyerToken}`, 'idempotency-key': 'chk-1' },
    );
    expect(checkoutRes.data!.startCheckout.status).toBe('PENDING');

    const rawWebhook = JSON.stringify({
      externalId: checkoutRes.data!.startCheckout.externalId,
      status: 'APPROVED',
    });
    const sig = signWebhookPayload(rawWebhook, webhookSecret);
    for (let i = 0; i < 3; i += 1) {
      const wh = await fetch(`${baseUrl}/webhooks/payments`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-webhook-signature': sig },
        body: rawWebhook,
      });
      expect(wh.status).toBe(200);
    }

    const myTicketsRes = await gql<{
      myTickets: Array<{ id: string; status: string; eventTitle: string; sectorName: string }>;
    }>(
      baseUrl,
      `query { myTickets { id status eventTitle sectorName } }`,
      {},
      { authorization: `Bearer ${buyerToken}` },
    );
    expect(myTicketsRes.data!.myTickets).toHaveLength(1);
    expect(myTicketsRes.data!.myTickets[0]?.status).toBe('ACTIVE');
    expect(myTicketsRes.data!.myTickets[0]?.eventTitle).toBe('Show Teste');
    expect(myTicketsRes.data!.myTickets[0]?.sectorName).toBe('Pista');

    const eventOrdersRes = await gql<{
      eventOrders: Array<{ id: string; status: string; payment: { status: string } | null }>;
    }>(
      baseUrl,
      `query($eventId: UUID!) { eventOrders(eventId: $eventId) { id status payment { status } } }`,
      { eventId },
      { authorization: `Bearer ${orgToken}` },
    );
    expect(eventOrdersRes.data!.eventOrders[0]?.status).toBe('PAID');
    expect(eventOrdersRes.data!.eventOrders[0]?.payment?.status).toBe('APPROVED');

    const refundRes = await gql<{ cancelAndRefundOrder: { id: string; status: string } }>(
      baseUrl,
      `mutation($input: CancelAndRefundOrderInput!) { cancelAndRefundOrder(input: $input) { id status } }`,
      { input: { orderId, reason: 'Cancelamento pelo organizador' } },
      { authorization: `Bearer ${orgToken}` },
    );
    expect(refundRes.data!.cancelAndRefundOrder.status).toBe('REFUNDED');
  });
});
