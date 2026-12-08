import cors from 'cors';
import express, { type Express, type Request, type Response } from 'express';
import { createYoga } from 'graphql-yoga';
import { createIdentityModule, type IIdentityModule } from '@/modules/identity/index.js';
import { env } from '@/shared/config/env.js';
import {
  createGraphQLContext,
  type IGraphQLContext,
} from '@/shared/presentation/graphql/context.js';
import { createCookiePlugin, type TCookieJar } from '@/shared/presentation/graphql/cookies.js';
import { maskGraphQLError } from '@/shared/presentation/graphql/errors.js';
import { createGraphQLSchema } from '@/shared/presentation/graphql/schema.js';

export interface ICreateAppOptions {
  identityModule?: IIdentityModule;
}

export function createApp(options: ICreateAppOptions = {}): Express {
  const app = express();
  const identityModule = options.identityModule ?? createIdentityModule();
  const cookieJar: TCookieJar = new WeakMap();

  app.use(
    cors({
      origin: env.CORS_ORIGIN,
      credentials: true,
    }),
  );

  app.get('/health', (_req: Request, res: Response): void => {
    res.status(200).json({
      status: 'ok',
      service: 'eventos-api',
      timestamp: new Date().toISOString(),
    });
  });

  app.get('/ready', (_req: Request, res: Response): void => {
    res.status(200).json({
      status: 'ready',
      service: 'eventos-api',
    });
  });

  const yoga = createYoga({
    schema: createGraphQLSchema({ moduleResolvers: [identityModule.resolvers] }),
    graphqlEndpoint: '/graphql',
    cors: false,
    logging: false,
    maskedErrors: { maskError: maskGraphQLError },
    plugins: [createCookiePlugin(cookieJar)],
    context: ({ request }): IGraphQLContext =>
      createGraphQLContext({
        request,
        accessTokenVerifier: identityModule.facade,
        cookieJar,
      }),
  });

  app.use('/graphql', yoga);

  return app;
}
