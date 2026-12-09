import { randomUUID } from 'node:crypto';
import type {
  ICatalogLoaderFacade,
  ICatalogLoaders,
} from '@/modules/catalog/presentation/graphql/dataloaders.js';
import { createCatalogLoaders } from '@/modules/catalog/presentation/graphql/dataloaders.js';
import type { TUserRole } from '@/modules/identity/domain/constants.js';
import type {
  IPaymentsLoaderFacade,
  IPaymentsLoaders,
} from '@/modules/payments/presentation/graphql/dataloaders.js';
import { createPaymentsLoaders } from '@/modules/payments/presentation/graphql/dataloaders.js';
import {
  ACCESS_COOKIE_NAME,
  REFRESH_COOKIE_NAME,
  parseCookies,
  serializeAuthCookies,
  serializeClearAuthCookies,
  type TCookieJar,
} from '@/shared/presentation/graphql/cookies.js';

export interface IAuthenticatedUser {
  userId: string;
  role: TUserRole;
}

export interface IAccessTokenVerifier {
  verifyAccessToken(token: string): IAuthenticatedUser | null;
}

export interface IGraphQLContext {
  requestId: string;
  idempotencyKey: string | null;
  queuePassToken: string | null;
  clientIp: string;
  user: IAuthenticatedUser | null;
  refreshTokenFromCookie: string | null;
  loaders: {
    catalog: ICatalogLoaders;
    payments: IPaymentsLoaders;
  };
  setAuthCookies(accessToken: string, refreshToken: string): void;
  clearAuthCookies(): void;
}

export interface ICreateContextParams {
  request: Request;
  accessTokenVerifier: IAccessTokenVerifier;
  catalogFacade: ICatalogLoaderFacade;
  paymentsFacade?: IPaymentsLoaderFacade;
  cookieJar: TCookieJar;
}

const BEARER_PREFIX = 'Bearer ';

function extractBearerToken(request: Request): string | null {
  const header = request.headers.get('authorization');
  if (!header?.startsWith(BEARER_PREFIX)) {
    return null;
  }
  const token = header.slice(BEARER_PREFIX.length).trim();
  return token.length > 0 ? token : null;
}

const EMPTY_PAYMENTS_FACADE: IPaymentsLoaderFacade = {
  findLatestPaymentsByOrderIds: async () => [],
};

export function createGraphQLContext(params: ICreateContextParams): IGraphQLContext {
  const { request, accessTokenVerifier, catalogFacade, paymentsFacade, cookieJar } = params;
  const cookies = parseCookies(request.headers.get('cookie'));
  const accessToken = extractBearerToken(request) ?? cookies[ACCESS_COOKIE_NAME] ?? null;
  const user = accessToken ? accessTokenVerifier.verifyAccessToken(accessToken) : null;

  const pushCookies = (serialized: string[]): void => {
    const current = cookieJar.get(request) ?? [];
    cookieJar.set(request, [...current, ...serialized]);
  };

  const forwardedFor = request.headers.get('x-forwarded-for');
  const clientIp = forwardedFor?.split(',')[0]?.trim() || 'unknown';
  const rawIdempotencyKey = request.headers.get('idempotency-key')?.trim();

  return {
    requestId: request.headers.get('x-request-id') ?? randomUUID(),
    idempotencyKey: rawIdempotencyKey && rawIdempotencyKey.length > 0 ? rawIdempotencyKey : null,
    queuePassToken:
      request.headers.get('x-queue-pass')?.trim() ??
      request.headers.get('queue-pass')?.trim() ??
      null,
    clientIp,
    user,
    refreshTokenFromCookie: cookies[REFRESH_COOKIE_NAME] ?? null,
    loaders: {
      catalog: createCatalogLoaders(catalogFacade),
      payments: createPaymentsLoaders(paymentsFacade ?? EMPTY_PAYMENTS_FACADE),
    },
    setAuthCookies: (access: string, refresh: string): void => {
      pushCookies(serializeAuthCookies(access, refresh));
    },
    clearAuthCookies: (): void => {
      pushCookies(serializeClearAuthCookies());
    },
  };
}
