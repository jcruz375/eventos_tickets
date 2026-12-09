import type { AddressInfo } from 'node:net';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Server } from 'node:http';
import { createApp } from '@/app.js';
import { makeInMemoryCatalogModule } from '@/modules/catalog/application/testing/makeInMemoryCatalogModule.js';
import { makeInMemoryIdentityModule } from '@/modules/identity/application/testing/makeInMemoryIdentityModule.js';
import { makeInMemoryPaymentsModule } from '@/modules/payments/application/testing/makeInMemoryPaymentsModule.js';
import { makeInMemoryTicketingModule } from '@/modules/ticketing/application/testing/makeInMemoryTicketingModule.js';

interface IHealthResponse {
  status: string;
  service: string;
  timestamp?: string;
}

interface IGraphQLHealthResponse {
  data: {
    health: IHealthResponse;
  };
}

describe('API smoke checks', () => {
  let server: Server;
  let baseUrl: string;

  beforeAll(async () => {
    const identityModule = makeInMemoryIdentityModule();
    const catalogModule = makeInMemoryCatalogModule(identityModule.facade);
    const ticketingModule = makeInMemoryTicketingModule(
      catalogModule.facade,
      identityModule.facade,
    );
    const app = createApp({
      identityModule,
      catalogModule,
      ticketingModule,
      paymentsModule: makeInMemoryPaymentsModule(ticketingModule.facade),
    });
    await new Promise<void>((resolve) => {
      server = app.listen(0, () => {
        const address = server.address() as AddressInfo;
        baseUrl = `http://127.0.0.1:${address.port}`;
        resolve();
      });
    });
  });

  afterAll(async () => {
    await new Promise<void>((resolve, reject) => {
      server.close((err) => {
        if (err) {
          reject(err);
          return;
        }
        resolve();
      });
    });
  });

  it('returns 200 on GET /health', async () => {
    const response = await fetch(`${baseUrl}/health`);
    expect(response.status).toBe(200);
    const body = (await response.json()) as IHealthResponse;
    expect(body.status).toBe('ok');
    expect(body.service).toBe('eventos-api');
  });

  it('returns 200 on GET /ready', async () => {
    const response = await fetch(`${baseUrl}/ready`);
    expect(response.status).toBe(200);
    const body = (await response.json()) as IHealthResponse;
    expect(body.status).toBe('ready');
  });

  it('responds to GraphQL health query', async () => {
    const response = await fetch(`${baseUrl}/graphql`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        query: '{ health { status service timestamp } }',
      }),
    });
    expect(response.status).toBe(200);
    const body = (await response.json()) as IGraphQLHealthResponse;
    expect(body.data.health.status).toBe('ok');
    expect(body.data.health.service).toBe('eventos-api');
  });
});
