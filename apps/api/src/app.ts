import cors from 'cors';
import express, { type Express, type Request, type Response } from 'express';
import { createYoga } from 'graphql-yoga';
import { createAntifraudModule, type IAntifraudModule } from '@/modules/antifraud/index.js';
import { createCatalogModule, type ICatalogModule } from '@/modules/catalog/index.js';
import { createCheckinModule, type ICheckinModule } from '@/modules/checkin/index.js';
import { createIdentityModule, type IIdentityModule } from '@/modules/identity/index.js';
import { createPaymentsModule, type IPaymentsModule } from '@/modules/payments/index.js';
import { createTicketingModule, type ITicketingModule } from '@/modules/ticketing/index.js';
import { createWaitingRoomModule, type IWaitingRoomModule } from '@/modules/waiting-room/index.js';
import { env } from '@/shared/config/env.js';
import { createChaosRouter } from '@/shared/infrastructure/chaos/chaosRouter.js';
import {
  httpRequestDurationSeconds,
  metricsRegistry,
} from '@/shared/infrastructure/metrics/prometheusMetrics.js';
import {
  createGraphQLContext,
  type IGraphQLContext,
} from '@/shared/presentation/graphql/context.js';
import { createCookiePlugin, type TCookieJar } from '@/shared/presentation/graphql/cookies.js';
import { maskGraphQLError } from '@/shared/presentation/graphql/errors.js';
import { createGraphQLSchema } from '@/shared/presentation/graphql/schema.js';
import {
  createDisableIntrospectionPlugin,
  createMaxAliasesPlugin,
  createMaxDepthPlugin,
  createQueryComplexityPlugin,
} from '@/shared/presentation/graphql/securityPlugins.js';

const STARTED_AT = new Date().toISOString();

export interface ICreateAppOptions {
  identityModule?: IIdentityModule;
  catalogModule?: ICatalogModule;
  ticketingModule?: ITicketingModule;
  paymentsModule?: IPaymentsModule;
  waitingRoomModule?: IWaitingRoomModule;
  checkinModule?: ICheckinModule;
  antifraudModule?: IAntifraudModule;
  disableIntrospection?: boolean;
  maxQueryDepth?: number;
  maxQueryAliases?: number;
  maxQueryComplexity?: number;
}

export function createApp(options: ICreateAppOptions = {}): Express {
  const app = express();
  const identityModule = options.identityModule ?? createIdentityModule();
  const catalogModule = options.catalogModule ?? createCatalogModule(identityModule.facade);
  const waitingRoomModule = options.waitingRoomModule ?? createWaitingRoomModule();
  const ticketingModule =
    options.ticketingModule ??
    createTicketingModule({
      catalogPort: catalogModule.facade,
      identityPort: identityModule.facade,
      waitingRoomPort: waitingRoomModule.facade,
    });
  const paymentsModule =
    options.paymentsModule ??
    createPaymentsModule({
      ticketingPort: ticketingModule.facade,
    });
  const checkinModule =
    options.checkinModule ??
    createCheckinModule({
      catalogPort: catalogModule.facade,
      ticketingPort: ticketingModule.facade,
      pubSub: waitingRoomModule.pubSub,
    });
  const antifraudModule =
    options.antifraudModule ??
    createAntifraudModule({
      updateOrderFraudStatus: async (
        _orderId: string,
        _fraudStatus: 'CLEAR' | 'FLAGGED' | 'BLOCKED',
      ) => {
        // Delegated to ticketing order fraud status update
      },
    });
  const cookieJar: TCookieJar = new WeakMap();

  app.use(
    cors({
      origin: env.CORS_ORIGIN,
      credentials: true,
    }),
  );

  app.use((req: Request, res: Response, next) => {
    const start = process.hrtime.bigint();
    res.on('finish', () => {
      const durationSeconds = Number(process.hrtime.bigint() - start) / 1e9;
      httpRequestDurationSeconds.observe(
        {
          method: req.method,
          route: req.route?.path ?? req.path,
          status_code: String(res.statusCode),
        },
        durationSeconds,
      );
    });
    next();
  });

  app.get('/health', (_req: Request, res: Response): void => {
    res.status(200).json({
      status: 'ok',
      service: 'eventos-api',
      timestamp: new Date().toISOString(),
      startedAt: STARTED_AT,
    });
  });

  app.get('/ready', (_req: Request, res: Response): void => {
    res.status(200).json({
      status: 'ready',
      service: 'eventos-api',
    });
  });

  app.get('/metrics', async (_req: Request, res: Response): Promise<void> => {
    res.setHeader('Content-Type', metricsRegistry.contentType);
    res.status(200).send(await metricsRegistry.metrics());
  });

  app.use('/uploads', catalogModule.uploadsRouter);
  app.use('/webhooks', paymentsModule.webhooksRouter);
  if (env.NODE_ENV !== 'production') {
    app.use('/chaos', createChaosRouter());
  }

  const disableIntrospection = options.disableIntrospection ?? env.NODE_ENV === 'production';

  const yoga = createYoga({
    schema: createGraphQLSchema({
      moduleResolvers: [
        identityModule.resolvers,
        catalogModule.resolvers,
        ticketingModule.resolvers,
        paymentsModule.resolvers,
        waitingRoomModule.resolvers,
        checkinModule.resolvers,
        antifraudModule.resolvers,
      ],
    }),
    graphqlEndpoint: '/graphql',
    cors: false,
    logging: false,
    maskedErrors: { maskError: maskGraphQLError },
    plugins: [
      createCookiePlugin(cookieJar),
      createMaxDepthPlugin(options.maxQueryDepth ?? 7),
      createMaxAliasesPlugin(options.maxQueryAliases ?? 15),
      createQueryComplexityPlugin(options.maxQueryComplexity ?? 15000),
      createDisableIntrospectionPlugin(disableIntrospection),
    ],
    context: ({ request }): IGraphQLContext =>
      createGraphQLContext({
        request,
        accessTokenVerifier: identityModule.facade,
        catalogFacade: catalogModule.facade,
        paymentsFacade: paymentsModule.facade,
        cookieJar,
      }),
  });

  app.use('/graphql', yoga);

  return app;
}
