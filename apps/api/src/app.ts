import cors from 'cors';
import express, { type Express, type Request, type Response } from 'express';
import { createYoga } from 'graphql-yoga';
import { env } from '@/shared/config/env.js';
import { createGraphQLSchema } from '@/shared/presentation/graphql/schema.js';

export function createApp(): Express {
  const app = express();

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
    schema: createGraphQLSchema(),
    graphqlEndpoint: '/graphql',
    maskedErrors: env.NODE_ENV === 'production',
  });

  app.use('/graphql', yoga);

  return app;
}
