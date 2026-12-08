import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '@/app.js';
import { makeInMemoryCatalogModule } from '@/modules/catalog/application/testing/makeInMemoryCatalogModule.js';
import { makeInMemoryIdentityModule } from '@/modules/identity/application/testing/makeInMemoryIdentityModule.js';
import { VALID_CPF } from '@/modules/identity/application/testing/makeIdentityHarness.js';
import { makeInMemoryTicketingModule } from '@/modules/ticketing/application/testing/makeInMemoryTicketingModule.js';

interface IGraphQLError {
  message: string;
  extensions?: { code?: string; fields?: { path: string }[] };
}

interface IGraphQLResponse<TData> {
  data: TData | null;
  errors?: IGraphQLError[];
}

interface IAuthPayloadData {
  user: { id: string; email: string; cpfMasked: string; role: string };
  accessToken: string;
  refreshToken: string;
}

const REGISTER = `mutation Register($input: RegisterInput!) {
  register(input: $input) { user { id email cpfMasked role } accessToken refreshToken }
}`;
const REFRESH = `mutation Refresh($input: RefreshSessionInput) {
  refreshSession(input: $input) { user { id } accessToken refreshToken }
}`;
const LOGOUT = `mutation Logout { logout }`;
const ME = `query Me { me { id email role } }`;

describe('identity GraphQL (HTTP)', () => {
  let server: Server;
  let url: string;

  beforeAll(async () => {
    const identityModule = makeInMemoryIdentityModule();
    const catalogModule = makeInMemoryCatalogModule(identityModule.facade);
    const app = createApp({
      identityModule,
      catalogModule,
      ticketingModule: makeInMemoryTicketingModule(catalogModule.facade, identityModule.facade),
    });
    await new Promise<void>((resolve) => {
      server = app.listen(0, () => {
        url = `http://127.0.0.1:${(server.address() as AddressInfo).port}/graphql`;
        resolve();
      });
    });
  });

  afterAll(async () => {
    await new Promise<void>((resolve) => {
      server.close(() => {
        resolve();
      });
    });
  });

  async function gql<TData>(
    query: string,
    variables?: Record<string, unknown>,
    headers: Record<string, string> = {},
  ): Promise<{ body: IGraphQLResponse<TData>; setCookies: string[] }> {
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...headers },
      body: JSON.stringify({ query, variables }),
    });
    return {
      body: (await response.json()) as IGraphQLResponse<TData>,
      setCookies: response.headers.getSetCookie(),
    };
  }

  function toCookieHeader(setCookies: string[]): string {
    return setCookies
      .map((cookie) => cookie.split(';')[0] ?? '')
      .filter((pair) => !pair.endsWith('='))
      .join('; ');
  }

  const registerVariables = (email: string, cpf: string): Record<string, unknown> => ({
    input: { name: 'Maria Silva', email, cpf, password: 'senha-forte-123' },
  });

  it('web flow: HttpOnly cookies authenticate me, refresh and logout', async () => {
    const register = await gql<{ register: IAuthPayloadData }>(
      REGISTER,
      registerVariables('web@example.com', VALID_CPF),
    );
    expect(register.body.errors).toBeUndefined();
    expect(register.body.data?.register.user.cpfMasked).toBe('***.982.247-**');

    expect(register.setCookies).toHaveLength(2);
    for (const cookie of register.setCookies) {
      expect(cookie).toContain('HttpOnly');
      expect(cookie).toContain('SameSite=Lax');
      expect(cookie).toContain('Path=/');
    }

    const cookieHeader = toCookieHeader(register.setCookies);
    const me = await gql<{ me: { email: string } }>(ME, undefined, { cookie: cookieHeader });
    expect(me.body.data?.me.email).toBe('web@example.com');

    const refreshed = await gql<{ refreshSession: IAuthPayloadData }>(REFRESH, undefined, {
      cookie: cookieHeader,
    });
    expect(refreshed.body.errors).toBeUndefined();
    expect(refreshed.setCookies).toHaveLength(2);

    const logout = await gql<{ logout: boolean }>(LOGOUT, undefined, {
      cookie: toCookieHeader(refreshed.setCookies),
    });
    expect(logout.body.data?.logout).toBe(true);
    expect(logout.setCookies.every((cookie) => cookie.includes('Max-Age=0'))).toBe(true);
  });

  it('mobile flow: Authorization Bearer authenticates me', async () => {
    const register = await gql<{ register: IAuthPayloadData }>(
      REGISTER,
      registerVariables('mobile@example.com', '12345678909'),
    );
    const accessToken = register.body.data?.register.accessToken ?? '';
    const me = await gql<{ me: { email: string } }>(ME, undefined, {
      authorization: `Bearer ${accessToken}`,
    });
    expect(me.body.data?.me.email).toBe('mobile@example.com');
  });

  it('returns UNAUTHENTICATED for me without credentials', async () => {
    const me = await gql<{ me: unknown }>(ME);
    expect(me.body.errors?.[0]?.extensions?.code).toBe('UNAUTHENTICATED');
  });

  it('returns BAD_USER_INPUT with invalid fields', async () => {
    const result = await gql<unknown>(REGISTER, {
      input: { name: 'a', email: 'nope', cpf: '1', password: '1' },
    });
    const error = result.body.errors?.[0];
    expect(error?.extensions?.code).toBe('BAD_USER_INPUT');
    expect(error?.extensions?.fields?.map((field) => field.path)).toEqual(
      expect.arrayContaining(['name', 'email', 'cpf', 'password']),
    );
  });

  it('maps domain errors (EMAIL_ALREADY_IN_USE, INVALID_CPF)', async () => {
    await gql(REGISTER, registerVariables('dup@example.com', '11144477735'));
    const duplicate = await gql<unknown>(
      REGISTER,
      registerVariables('dup@example.com', '39053344705'),
    );
    expect(duplicate.body.errors?.[0]?.extensions?.code).toBe('EMAIL_ALREADY_IN_USE');

    const invalid = await gql<unknown>(REGISTER, registerVariables('x@example.com', '11111111111'));
    expect(invalid.body.errors?.[0]?.extensions?.code).toBe('INVALID_CPF');
  });

  it('REFRESH_TOKEN_REUSED when an old refresh token is replayed, then family is dead', async () => {
    const register = await gql<{ register: IAuthPayloadData }>(
      REGISTER,
      registerVariables('reuse@example.com', '86288366757'),
    );
    const rt1 = register.body.data?.register.refreshToken ?? '';
    const rotated = await gql<{ refreshSession: IAuthPayloadData }>(REFRESH, {
      input: { refreshToken: rt1 },
    });
    const rt2 = rotated.body.data?.refreshSession.refreshToken ?? '';

    const replay = await gql<unknown>(REFRESH, { input: { refreshToken: rt1 } });
    expect(replay.body.errors?.[0]?.extensions?.code).toBe('REFRESH_TOKEN_REUSED');
    expect(replay.setCookies.every((cookie) => cookie.includes('Max-Age=0'))).toBe(true);

    const afterRevoke = await gql<unknown>(REFRESH, { input: { refreshToken: rt2 } });
    expect(afterRevoke.body.errors?.[0]?.extensions?.code).toBe('INVALID_REFRESH_TOKEN');
  });
});
