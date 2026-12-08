import {
  MeDocument,
  RefreshSessionDocument,
  UserRole,
  type TypedDocumentNode,
} from '@eventos/graphql';
import type { Variables } from 'graphql-request';
import type { IStoredTokens, ITokenStorage } from '@/lib/auth/tokenStorage';
import { createMobileGraphQLClient, type IGraphQLRequester } from './client';

function makeUnauthenticatedError(): Error & {
  response: { errors: { message: string; extensions: { code: string } }[] };
} {
  const err = new Error('Autenticação necessária.') as Error & {
    response: { errors: { message: string; extensions: { code: string } }[] };
  };
  err.response = {
    errors: [{ message: 'Autenticação necessária.', extensions: { code: 'UNAUTHENTICATED' } }],
  };
  return err;
}

function createMemoryTokenStorage(initial: IStoredTokens | null): ITokenStorage {
  let current: IStoredTokens | null = initial;
  return {
    getTokens: async (): Promise<IStoredTokens | null> => current,
    setTokens: async (tokens: IStoredTokens): Promise<void> => {
      current = tokens;
    },
    clearTokens: async (): Promise<void> => {
      current = null;
    },
  };
}

describe('Mobile GraphQL refresh mutex', () => {
  it('fires only ONE RefreshSession when 3 concurrent requests receive UNAUTHENTICATED', async () => {
    const tokenStorage = createMemoryTokenStorage({
      accessToken: 'expired-at',
      refreshToken: 'valid-rt-1',
    });

    let refreshCallCount = 0;
    let meCallCount = 0;

    const requester: IGraphQLRequester = {
      async request<TResult, TVariables extends Variables>(
        document: TypedDocumentNode<TResult, TVariables>,
        _variables?: TVariables,
        headers?: Record<string, string>,
      ): Promise<TResult> {
        if (Object.is(document, RefreshSessionDocument)) {
          refreshCallCount += 1;
          await new Promise<void>((resolve) => {
            setTimeout(() => resolve(), 20);
          });
          return {
            refreshSession: {
              accessToken: 'fresh-at-2',
              refreshToken: 'fresh-rt-2',
              user: {
                id: 'user-1',
                name: 'Maria',
                email: 'maria@example.com',
                cpfMasked: '***.456.789-**',
                role: UserRole.Buyer,
                createdAt: '2026-01-01T00:00:00.000Z',
              },
            },
          } as TResult;
        }

        if (Object.is(document, MeDocument)) {
          meCallCount += 1;
          if (headers?.authorization !== 'Bearer fresh-at-2') {
            throw makeUnauthenticatedError();
          }
          return {
            me: {
              id: 'user-1',
              name: 'Maria',
              email: 'maria@example.com',
              cpfMasked: '***.456.789-**',
              role: UserRole.Buyer,
              createdAt: '2026-01-01T00:00:00.000Z',
            },
          } as TResult;
        }

        throw new Error('Unexpected document');
      },
    };

    const client = createMobileGraphQLClient({ requester, tokenStorage });

    const results = await Promise.all([
      client.execute(MeDocument),
      client.execute(MeDocument),
      client.execute(MeDocument),
    ]);

    expect(refreshCallCount).toBe(1);
    expect(meCallCount).toBe(6);
    expect(results.every((res) => res.me.id === 'user-1')).toBe(true);
    expect(await tokenStorage.getTokens()).toEqual({
      accessToken: 'fresh-at-2',
      refreshToken: 'fresh-rt-2',
    });
  });

  it('clears tokens and calls onSessionInvalidated once when refresh fails', async () => {
    const tokenStorage = createMemoryTokenStorage({
      accessToken: 'expired-at',
      refreshToken: 'reused-rt',
    });
    const onSessionInvalidated = jest.fn();

    const requester: IGraphQLRequester = {
      async request<TResult>(): Promise<TResult> {
        await new Promise<void>((resolve) => {
          setTimeout(() => resolve(), 10);
        });
        throw makeUnauthenticatedError();
      },
    };

    const client = createMobileGraphQLClient({
      requester,
      tokenStorage,
      onSessionInvalidated,
    });

    const settled = await Promise.allSettled([
      client.execute(MeDocument),
      client.execute(MeDocument),
      client.execute(MeDocument),
    ]);

    expect(settled.every((item) => item.status === 'rejected')).toBe(true);
    expect(await tokenStorage.getTokens()).toBeNull();
    expect(onSessionInvalidated).toHaveBeenCalledTimes(1);
  });
});
