import { randomUUID } from 'node:crypto';
import type {
  ICatalogLoaderFacade,
  ICatalogLoaders,
} from '@/modules/catalog/presentation/graphql/dataloaders.js';
import { createCatalogLoaders } from '@/modules/catalog/presentation/graphql/dataloaders.js';
import type { TUserRole } from '@/modules/identity/domain/constants.js';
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
  user: IAuthenticatedUser | null;
  refreshTokenFromCookie: string | null;
  loaders: {
    catalog: ICatalogLoaders;
  };
  setAuthCookies(accessToken: string, refreshToken: string): void;
  clearAuthCookies(): void;
}

export interface ICreateContextParams {
  request: Request;
  accessTokenVerifier: IAccessTokenVerifier;
  catalogFacade: ICatalogLoaderFacade;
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

export function createGraphQLContext(params: ICreateContextParams): IGraphQLContext {
  const { request, accessTokenVerifier, catalogFacade, cookieJar } = params;
  const cookies = parseCookies(request.headers.get('cookie'));
  const accessToken = extractBearerToken(request) ?? cookies[ACCESS_COOKIE_NAME] ?? null;
  const user = accessToken ? accessTokenVerifier.verifyAccessToken(accessToken) : null;

  const pushCookies = (serialized: string[]): void => {
    const current = cookieJar.get(request) ?? [];
    cookieJar.set(request, [...current, ...serialized]);
  };

  return {
    requestId: request.headers.get('x-request-id') ?? randomUUID(),
    user,
    refreshTokenFromCookie: cookies[REFRESH_COOKIE_NAME] ?? null,
    loaders: {
      catalog: createCatalogLoaders(catalogFacade),
    },
    setAuthCookies: (access: string, refresh: string): void => {
      pushCookies(serializeAuthCookies(access, refresh));
    },
    clearAuthCookies: (): void => {
      pushCookies(serializeClearAuthCookies());
    },
  };
}
