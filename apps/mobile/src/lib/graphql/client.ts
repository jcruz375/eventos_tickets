import { RefreshSessionDocument, type TypedDocumentNode } from '@eventos/graphql';
import { ClientError, GraphQLClient, type Variables } from 'graphql-request';
import { MOBILE_GRAPHQL_ENDPOINT } from '@/lib/auth/constants';
import { secureTokenStorage, type ITokenStorage } from '@/lib/auth/tokenStorage';

interface IGraphQLErrorExtensions {
  code?: unknown;
}

interface IGraphQLErrorEntry {
  message?: unknown;
  extensions?: IGraphQLErrorExtensions;
}

export interface IGraphQLRequester {
  request<TResult, TVariables extends Variables>(
    document: TypedDocumentNode<TResult, TVariables>,
    variables?: TVariables,
    requestHeaders?: Record<string, string>,
  ): Promise<TResult>;
}

export interface IMobileGraphQLClientDeps {
  requester?: IGraphQLRequester;
  tokenStorage: ITokenStorage;
  onSessionInvalidated?: () => void;
}

export interface IExecuteOptions {
  skipRefresh?: boolean;
}

export interface IMobileGraphQLClient {
  execute<TResult, TVariables extends Variables>(
    document: TypedDocumentNode<TResult, TVariables>,
    variables?: TVariables,
    options?: IExecuteOptions,
  ): Promise<TResult>;
}

export function extractGraphQLErrorCode(error: unknown): string | null {
  if (error instanceof ClientError) {
    const firstError = error.response.errors?.[0] as IGraphQLErrorEntry | undefined;
    const code = firstError?.extensions?.code;
    return typeof code === 'string' ? code : null;
  }
  if (typeof error === 'object' && error !== null && 'response' in error) {
    const response = (error as { response?: { errors?: IGraphQLErrorEntry[] } }).response;
    const code = response?.errors?.[0]?.extensions?.code;
    return typeof code === 'string' ? code : null;
  }
  return null;
}

export function extractGraphQLErrorMessage(error: unknown, fallbackMessage: string): string {
  if (error instanceof ClientError) {
    const firstError = error.response.errors?.[0] as IGraphQLErrorEntry | undefined;
    if (typeof firstError?.message === 'string' && firstError.message.length > 0) {
      return firstError.message;
    }
  }
  if (error instanceof Error && error.message.length > 0) {
    return error.message;
  }
  return fallbackMessage;
}

export function createMobileGraphQLClient(deps: IMobileGraphQLClientDeps): IMobileGraphQLClient {
  const requester: IGraphQLRequester = deps.requester ?? new GraphQLClient(MOBILE_GRAPHQL_ENDPOINT);

  let inFlightRefresh: Promise<string | null> | null = null;

  const refreshAccessToken = async (): Promise<string | null> => {
    if (inFlightRefresh) {
      return inFlightRefresh;
    }

    inFlightRefresh = (async (): Promise<string | null> => {
      try {
        const tokens = await deps.tokenStorage.getTokens();
        if (!tokens?.refreshToken) {
          await deps.tokenStorage.clearTokens();
          deps.onSessionInvalidated?.();
          return null;
        }

        const result = await requester.request(RefreshSessionDocument, {
          input: { refreshToken: tokens.refreshToken },
        });

        await deps.tokenStorage.setTokens({
          accessToken: result.refreshSession.accessToken,
          refreshToken: result.refreshSession.refreshToken,
        });

        return result.refreshSession.accessToken;
      } catch {
        await deps.tokenStorage.clearTokens();
        deps.onSessionInvalidated?.();
        return null;
      } finally {
        inFlightRefresh = null;
      }
    })();

    return inFlightRefresh;
  };

  const performRequest = async <TResult, TVariables extends Variables>(
    document: TypedDocumentNode<TResult, TVariables>,
    variables: TVariables | undefined,
    accessToken: string | null,
  ): Promise<TResult> => {
    const headers: Record<string, string> = accessToken
      ? { authorization: `Bearer ${accessToken}` }
      : {};
    return requester.request<TResult, TVariables>(document, variables, headers);
  };

  return {
    async execute<TResult, TVariables extends Variables>(
      document: TypedDocumentNode<TResult, TVariables>,
      variables?: TVariables,
      options: IExecuteOptions = {},
    ): Promise<TResult> {
      const tokens = await deps.tokenStorage.getTokens();

      try {
        return await performRequest(document, variables, tokens?.accessToken ?? null);
      } catch (error) {
        const isUnauthenticated = extractGraphQLErrorCode(error) === 'UNAUTHENTICATED';
        if (options.skipRefresh || !isUnauthenticated) {
          throw error;
        }

        const nextAccessToken = await refreshAccessToken();
        if (!nextAccessToken) {
          throw error;
        }

        return performRequest(document, variables, nextAccessToken);
      }
    },
  };
}

let sessionInvalidatedHandler: (() => void) | null = null;

export function setMobileSessionInvalidatedHandler(handler: (() => void) | null): void {
  sessionInvalidatedHandler = handler;
}

export const mobileGraphQLClient: IMobileGraphQLClient = createMobileGraphQLClient({
  tokenStorage: secureTokenStorage,
  onSessionInvalidated: (): void => {
    sessionInvalidatedHandler?.();
  },
});
