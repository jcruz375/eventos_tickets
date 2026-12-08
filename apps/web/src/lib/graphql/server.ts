import type { TypedDocumentNode } from '@eventos/graphql';
import { QueryClient } from '@tanstack/react-query';
import { GraphQLClient, type Variables } from 'graphql-request';

const DEFAULT_STALE_TIME_MS = 30_000;

export function createServerQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: DEFAULT_STALE_TIME_MS,
      },
    },
  });
}

type TServerRequestFn = <TResult, TVariables extends Variables>(
  document: TypedDocumentNode<TResult, TVariables>,
  variables?: TVariables,
) => Promise<TResult>;

export async function executeServerGraphQL<TResult, TVariables extends Variables>(
  document: TypedDocumentNode<TResult, TVariables>,
  variables?: TVariables,
  cookieHeader?: string,
): Promise<TResult> {
  const apiUrl: string =
    process.env.API_INTERNAL_URL ?? process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000';
  const client = new GraphQLClient(`${apiUrl}/graphql`, {
    headers: cookieHeader ? { cookie: cookieHeader } : undefined,
  });
  const requestFn = client.request.bind(client) as TServerRequestFn;
  return requestFn<TResult, TVariables>(document, variables);
}
