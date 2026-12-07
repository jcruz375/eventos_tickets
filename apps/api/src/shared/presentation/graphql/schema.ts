import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadFilesSync } from '@graphql-tools/load-files';
import { makeExecutableSchema } from '@graphql-tools/schema';
import type { GraphQLSchema } from 'graphql';

const __dirname = dirname(fileURLToPath(import.meta.url));

export interface IHealthStatus {
  status: string;
  service: string;
  timestamp: string;
}

export function createGraphQLSchema(): GraphQLSchema {
  const typeDefs = loadFilesSync(resolve(__dirname, 'base.graphql'));

  const resolvers = {
    Query: {
      health: (): IHealthStatus => ({
        status: 'ok',
        service: 'eventos-api',
        timestamp: new Date().toISOString(),
      }),
    },
  };

  return makeExecutableSchema({
    typeDefs,
    resolvers,
  });
}
