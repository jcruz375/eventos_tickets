import { RefreshSessionDocument, type TypedDocumentNode } from '@eventos/graphql';
import { ClientError, GraphQLClient, type Variables } from 'graphql-request';

const API_BASE_URL: string = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000';
const GRAPHQL_ENDPOINT = `${API_BASE_URL}/graphql`;

export const webGraphQLClient = new GraphQLClient(GRAPHQL_ENDPOINT, {
  credentials: 'include',
});

let inFlightCookieRefresh: Promise<boolean> | null = null;

interface IGraphQLErrorExtensions {
  code?: unknown;
}

interface IGraphQLErrorEntry {
  message?: unknown;
  extensions?: IGraphQLErrorExtensions;
}

export function extractGraphQLErrorCode(error: unknown): string | null {
  if (error instanceof ClientError) {
    const firstError = error.response.errors?.[0] as IGraphQLErrorEntry | undefined;
    const code = firstError?.extensions?.code;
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

async function refreshCookieSession(): Promise<boolean> {
  if (inFlightCookieRefresh) {
    return inFlightCookieRefresh;
  }

  inFlightCookieRefresh = (async (): Promise<boolean> => {
    try {
      await webGraphQLClient.request(RefreshSessionDocument, {});
      return true;
    } catch {
      return false;
    } finally {
      inFlightCookieRefresh = null;
    }
  })();

  return inFlightCookieRefresh;
}

export interface IExecuteGraphQLOptions {
  skipRefresh?: boolean;
  headers?: Record<string, string>;
}

type TRequestFn = <TResult, TVariables extends Variables>(
  document: TypedDocumentNode<TResult, TVariables>,
  variables?: TVariables,
  requestHeaders?: Record<string, string>,
) => Promise<TResult>;

const sendWebRequest: TRequestFn = (document, variables, requestHeaders) =>
  (webGraphQLClient.request as TRequestFn)(document, variables, requestHeaders);

export async function executeGraphQL<TResult, TVariables extends Variables>(
  document: TypedDocumentNode<TResult, TVariables>,
  variables?: TVariables,
  options: IExecuteGraphQLOptions = {},
): Promise<TResult> {
  try {
    return await sendWebRequest<TResult, TVariables>(document, variables, options.headers);
  } catch (error) {
    const isUnauthenticated = extractGraphQLErrorCode(error) === 'UNAUTHENTICATED';
    if (!options.skipRefresh && isUnauthenticated) {
      const hasRefreshed = await refreshCookieSession();
      if (hasRefreshed) {
        return sendWebRequest<TResult, TVariables>(document, variables, options.headers);
      }
    }
    throw error;
  }
}
