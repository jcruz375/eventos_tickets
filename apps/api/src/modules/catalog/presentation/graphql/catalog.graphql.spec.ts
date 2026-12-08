import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { createApp } from '@/app.js';
import { makeInMemoryCatalogModule } from '@/modules/catalog/application/testing/makeInMemoryCatalogModule.js';
import { makeInMemoryIdentityModule } from '@/modules/identity/application/testing/makeInMemoryIdentityModule.js';
import { VALID_CPF } from '@/modules/identity/application/testing/makeIdentityHarness.js';
import { makeInMemoryTicketingModule } from '@/modules/ticketing/application/testing/makeInMemoryTicketingModule.js';

interface IGraphQLError {
  message: string;
  extensions?: { code?: string };
}

interface IGraphQLResponse<TData> {
  data: TData | null;
  errors?: IGraphQLError[];
}

describe('catalog GraphQL (HTTP, DataLoader & Envelop security)', () => {
  let server: Server;
  let url: string;
  let prodServer: Server;
  let prodUrl: string;
  const identityModule = makeInMemoryIdentityModule();
  const catalogModule = makeInMemoryCatalogModule(identityModule.facade);
  const ticketingModule = makeInMemoryTicketingModule(catalogModule.facade, identityModule.facade);

  beforeAll(async () => {
    const app = createApp({ identityModule, catalogModule, ticketingModule });
    await new Promise<void>((resolve) => {
      server = app.listen(0, () => {
        url = `http://127.0.0.1:${(server.address() as AddressInfo).port}/graphql`;
        resolve();
      });
    });

    const prodApp = createApp({
      identityModule,
      catalogModule,
      ticketingModule,
      disableIntrospection: true,
      maxQueryDepth: 7,
      maxQueryAliases: 15,
      maxQueryComplexity: 15000,
    });
    await new Promise<void>((resolve) => {
      prodServer = prodApp.listen(0, () => {
        prodUrl = `http://127.0.0.1:${(prodServer.address() as AddressInfo).port}/graphql`;
        resolve();
      });
    });
  });

  afterAll(async () => {
    await new Promise<void>((resolve) => {
      server.close(() => resolve());
    });
    await new Promise<void>((resolve) => {
      prodServer.close(() => resolve());
    });
  });

  async function gql<TData>(
    query: string,
    variables?: Record<string, unknown>,
    token?: string,
    targetUrl: string = url,
  ): Promise<IGraphQLResponse<TData>> {
    const headers: Record<string, string> = { 'content-type': 'application/json' };
    if (token) {
      headers.authorization = `Bearer ${token}`;
    }
    const response = await fetch(targetUrl, {
      method: 'POST',
      headers,
      body: JSON.stringify({ query, variables }),
    });
    return (await response.json()) as IGraphQLResponse<TData>;
  }

  async function registerOrganizer(email: string, cpf: string): Promise<string> {
    const res = await gql<{ register: { accessToken: string } }>(
      `mutation Reg($input: RegisterInput!) {
        register(input: $input) { accessToken }
      }`,
      {
        input: {
          name: 'Organizador Teste',
          email,
          cpf,
          password: 'senha-forte-123',
          role: 'ORGANIZER',
        },
      },
    );
    return res.data?.register.accessToken ?? '';
  }

  it('executes nested events query without N+1 using per-request DataLoaders', async () => {
    const token = await registerOrganizer('org-n1@example.com', VALID_CPF);

    for (let i = 1; i <= 3; i += 1) {
      const created = await gql<{ createEvent: { id: string } }>(
        `mutation CreateEvent($input: CreateEventInput!) {
          createEvent(input: $input) { id }
        }`,
        {
          input: {
            title: `Evento N1 ${i}`,
            venueName: `Arena ${i}`,
            salesOpenAt: '2026-06-01T12:00:00.000Z',
            startsAt: '2026-07-01T20:00:00.000Z',
          },
        },
        token,
      );
      const eventId = created.data?.createEvent.id ?? '';

      const pista = await gql<{ createSector: { id: string } }>(
        `mutation CreateSector($input: CreateSectorInput!) {
          createSector(input: $input) { id }
        }`,
        {
          input: {
            eventId,
            name: 'Pista',
            kind: 'GENERAL_ADMISSION',
            capacity: 100,
            svgShape: { kind: 'RECT', x: 50, y: 100, width: 200, height: 100 },
          },
        },
        token,
      );

      const cadeira = await gql<{ createSector: { id: string } }>(
        `mutation CreateSector($input: CreateSectorInput!) {
          createSector(input: $input) { id }
        }`,
        {
          input: {
            eventId,
            name: 'Cadeira Numerada',
            kind: 'SEATED',
            capacity: 4,
            svgShape: { kind: 'RECT', x: 300, y: 100, width: 200, height: 100 },
          },
        },
        token,
      );

      await gql(
        `mutation GenSeats($sectorId: UUID!, $gridConfig: GridConfigInput!) {
          generateSectorSeats(sectorId: $sectorId, gridConfig: $gridConfig) { id }
        }`,
        {
          sectorId: cadeira.data?.createSector.id,
          gridConfig: {
            rows: ['A', 'B'],
            cols: 2,
            aisleAfterCols: [],
            aisleAfterRows: [],
            blockedCodes: [],
          },
        },
        token,
      );

      await gql(
        `mutation CreateBatch($input: CreateTicketBatchInput!) {
          createTicketBatch(input: $input) { id }
        }`,
        {
          input: {
            sectorId: pista.data?.createSector.id,
            name: '1º Lote',
            sortOrder: 1,
            priceCents: 10000,
            capacity: 100,
          },
        },
        token,
      );

      await gql(
        `mutation Publish($id: UUID!) { publishEvent(id: $id) { id status } }`,
        { id: eventId },
        token,
      );
    }

    const sectorsSpy = vi.spyOn(catalogModule.facade, 'findSectorsByEventIds');
    const batchesSpy = vi.spyOn(catalogModule.facade, 'findBatchesBySectorIds');
    const seatsSpy = vi.spyOn(catalogModule.facade, 'findSeatsBySectorIds');

    const listed = await gql<{
      events: {
        items: {
          id: string;
          sectors: {
            id: string;
            batches: { id: string }[];
            seats: { id: string }[];
          }[];
        }[];
      };
    }>(`
      query ListNested {
        events(page: 1, limit: 10) {
          items {
            id
            sectors {
              id
              batches { id }
              seats { id }
            }
          }
        }
      }
    `);

    expect(listed.errors).toBeUndefined();
    expect(listed.data?.events.items).toHaveLength(3);
    expect(sectorsSpy).toHaveBeenCalledTimes(1);
    expect(batchesSpy).toHaveBeenCalledTimes(1);
    expect(seatsSpy).toHaveBeenCalledTimes(1);
  });

  it('rejects queries exceeding maxDepth, maxAliases, maxComplexity, and disables introspection in prod', async () => {
    const deepQuery = `
      query TooDeep {
        events {
          items {
            sectors {
              batches {
                id
              }
              availabilitySummary {
                totalCapacity
              }
            }
          }
        }
      }
    `;
    const tightDepthApp = createApp({
      identityModule,
      catalogModule,
      maxQueryDepth: 3,
    });
    const tightServer = await new Promise<Server>((resolve) => {
      const s = tightDepthApp.listen(0, () => resolve(s));
    });
    const tightUrl = `http://127.0.0.1:${(tightServer.address() as AddressInfo).port}/graphql`;

    const deepRes = await gql<unknown>(deepQuery, undefined, undefined, tightUrl);
    expect(deepRes.errors?.[0]?.extensions?.code).toBe('QUERY_DEPTH_LIMIT_EXCEEDED');
    await new Promise<void>((resolve) => {
      tightServer.close(() => resolve());
    });

    const aliasFields = Array.from({ length: 16 }, (_, idx) => `h${idx}: health { status }`).join(
      ' ',
    );
    const aliasRes = await gql<unknown>(`query TooManyAliases { ${aliasFields} }`);
    expect(aliasRes.errors?.[0]?.extensions?.code).toBe('QUERY_ALIASES_LIMIT_EXCEEDED');

    const complexRes = await gql<unknown>(`
      query TooComplex {
        events(limit: 50) {
          items {
            sectors {
              batches {
                id
                name
                priceCents
              }
              seats {
                id
                code
                status
              }
            }
          }
        }
      }
    `);
    expect(complexRes.errors?.[0]?.extensions?.code).toBe('QUERY_COMPLEXITY_LIMIT_EXCEEDED');

    const introRes = await gql<unknown>(
      `query Introspect { __schema { queryType { name } } }`,
      undefined,
      undefined,
      prodUrl,
    );
    expect(introRes.errors?.length).toBeGreaterThan(0);
  });
});
