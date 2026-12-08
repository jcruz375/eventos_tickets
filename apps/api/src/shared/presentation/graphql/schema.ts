import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadFilesSync } from '@graphql-tools/load-files';
import { makeExecutableSchema } from '@graphql-tools/schema';
import type { IResolvers } from '@graphql-tools/utils';
import type { GraphQLSchema } from 'graphql';
import type { IGraphQLContext } from '@/shared/presentation/graphql/context.js';

const __dirname = dirname(fileURLToPath(import.meta.url));

export interface IHealthStatus {
  status: string;
  service: string;
  timestamp: string;
}

export interface ICreateSchemaParams {
  moduleResolvers: IResolvers<unknown, IGraphQLContext>[];
}

function toGlob(path: string): string {
  return path.replace(/\\/g, '/');
}

export function createGraphQLSchema(params: ICreateSchemaParams): GraphQLSchema {
  const typeDefs = [
    ...loadFilesSync(resolve(__dirname, 'base.graphql')),
    ...loadFilesSync(
      toGlob(resolve(__dirname, '../../../modules/*/presentation/graphql/*.graphql')),
    ),
  ];

  const baseResolvers: IResolvers<unknown, IGraphQLContext> = {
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
    resolvers: [baseResolvers, ...params.moduleResolvers],
  });
}
