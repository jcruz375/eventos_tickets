import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '@/app.js';
import { makeInMemoryIdentityModule } from '@/modules/identity/application/testing/makeInMemoryIdentityModule.js';
import { makeTicketingHarness } from '@/modules/ticketing/application/testing/makeTicketingHarness.js';

interface IGraphQLResponse<T> {
  data?: T;
  errors?: Array<{
    message: string;
    extensions?: {
      code?: string;
    };
  }>;
}

describe('ticketing GraphQL API', () => {
  let server: Server;
  let baseUrl: string;
  let accessToken: string;
  let eventId: string;
  let seatedSectorId: string;
  let seatId: string;

  const harness = makeTicketingHarness();
  const identityModule = makeInMemoryIdentityModule();

  beforeAll(async () => {
    const app = createApp({
      identityModule,
      catalogModule: harness.catalogModule,
      ticketingModule: harness.ticketingModule,
    });

    await new Promise<void>((resolve) => {
      server = app.listen(0, () => {
        const address = server.address() as AddressInfo;
        baseUrl = `http://127.0.0.1:${address.port}`;
        resolve();
      });
    });

    const registerResp = await fetch(`${baseUrl}/graphql`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        query: `mutation Register($input: RegisterInput!) {
          register(input: $input) {
            user { id name }
            accessToken
          }
        }`,
        variables: {
          input: {
            name: 'Comprador GraphQL',
            email: 'comprador-gql@example.com',
            cpf: '52998224725',
            password: 'Password123!',
          },
        },
      }),
    });
    const registerBody = (await registerResp.json()) as IGraphQLResponse<{
      register: { user: { id: string; name: string }; accessToken: string };
    }>;

    const registeredUser = registerBody.data!.register.user;
    accessToken = registerBody.data!.register.accessToken;
    harness.seedBuyer(registeredUser.id, registeredUser.name, 'cpf-hash-gql');

    const seeded = await harness.seedPublishedEvent();
    eventId = seeded.event.id;
    seatedSectorId = seeded.seatedSector.id;
    seatId = seeded.seats[0]!.id;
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

  it('requires authentication for reserveTickets', async () => {
    const response = await fetch(`${baseUrl}/graphql`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        query: `mutation Reserve($input: ReserveTicketsInput!) {
          reserveTickets(input: $input) { id }
        }`,
        variables: {
          input: {
            eventId,
            items: [{ sectorId: seatedSectorId, seatId, pricingTier: 'FULL' }],
          },
        },
      }),
    });

    const body = (await response.json()) as IGraphQLResponse<{ reserveTickets: { id: string } }>;
    expect(body.errors?.[0]?.extensions?.code).toBe('UNAUTHENTICATED');
  });

  it('reserves tickets idempotently with Idempotency-Key, queries active reservation, and cancels', async () => {
    const mutation = `mutation Reserve($input: ReserveTicketsInput!) {
      reserveTickets(input: $input) {
        id
        status
        totalCents
        remainingSeconds
        items { id seatId pricingTier unitPriceCents }
      }
    }`;
    const variables = {
      input: {
        eventId,
        items: [{ sectorId: seatedSectorId, seatId, pricingTier: 'HALF' }],
      },
    };

    const firstResp = await fetch(`${baseUrl}/graphql`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${accessToken}`,
        'idempotency-key': 'idem-gql-001',
      },
      body: JSON.stringify({ query: mutation, variables }),
    });
    const firstBody = (await firstResp.json()) as IGraphQLResponse<{
      reserveTickets: {
        id: string;
        status: string;
        totalCents: number;
        items: Array<{ id: string }>;
      };
    }>;

    expect(firstBody.errors).toBeUndefined();
    const orderId = firstBody.data!.reserveTickets.id;
    expect(firstBody.data!.reserveTickets.status).toBe('RESERVED');
    expect(firstBody.data!.reserveTickets.totalCents).toBe(5000);

    const replayResp = await fetch(`${baseUrl}/graphql`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${accessToken}`,
        'idempotency-key': 'idem-gql-001',
      },
      body: JSON.stringify({ query: mutation, variables }),
    });
    const replayBody = (await replayResp.json()) as IGraphQLResponse<{
      reserveTickets: { id: string };
    }>;
    expect(replayBody.data?.reserveTickets.id).toBe(orderId);

    const activeResp = await fetch(`${baseUrl}/graphql`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify({
        query: `query Active($eventId: UUID!) {
          myActiveReservation(eventId: $eventId) { id status }
        }`,
        variables: { eventId },
      }),
    });
    const activeBody = (await activeResp.json()) as IGraphQLResponse<{
      myActiveReservation: { id: string; status: string } | null;
    }>;
    expect(activeBody.data?.myActiveReservation?.id).toBe(orderId);

    const cancelResp = await fetch(`${baseUrl}/graphql`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify({
        query: `mutation Cancel($orderId: UUID!) {
          cancelReservation(orderId: $orderId) { id status }
        }`,
        variables: { orderId },
      }),
    });
    const cancelBody = (await cancelResp.json()) as IGraphQLResponse<{
      cancelReservation: { id: string; status: string };
    }>;
    expect(cancelBody.data?.cancelReservation.status).toBe('CANCELLED');
  });
});
