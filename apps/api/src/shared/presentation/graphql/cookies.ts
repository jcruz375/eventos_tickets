import { parseCookie, stringifySetCookie } from 'cookie';
import type { Plugin } from 'graphql-yoga';
import { env, isCookieSecure } from '@/shared/config/env.js';

export const ACCESS_COOKIE_NAME = 'eventos_access_token';
export const REFRESH_COOKIE_NAME = 'eventos_refresh_token';
const ACCESS_COOKIE_MAX_AGE_SECONDS = 900;

export function parseCookies(header: string | null): Record<string, string | undefined> {
  return header ? parseCookie(header) : {};
}

function baseOptions(maxAgeSeconds: number): {
  httpOnly: boolean;
  sameSite: 'lax';
  secure: boolean;
  path: string;
  maxAge: number;
} {
  return {
    httpOnly: true,
    sameSite: 'lax',
    secure: isCookieSecure,
    path: '/',
    maxAge: maxAgeSeconds,
  };
}

export function serializeAuthCookies(accessToken: string, refreshToken: string): string[] {
  return [
    stringifySetCookie({
      name: ACCESS_COOKIE_NAME,
      value: accessToken,
      ...baseOptions(ACCESS_COOKIE_MAX_AGE_SECONDS),
    }),
    stringifySetCookie({
      name: REFRESH_COOKIE_NAME,
      value: refreshToken,
      ...baseOptions(env.JWT_REFRESH_TTL_SECONDS),
    }),
  ];
}

export function serializeClearAuthCookies(): string[] {
  return [
    stringifySetCookie({ name: ACCESS_COOKIE_NAME, value: '', ...baseOptions(0) }),
    stringifySetCookie({ name: REFRESH_COOKIE_NAME, value: '', ...baseOptions(0) }),
  ];
}

export type TCookieJar = WeakMap<Request, string[]>;

export function createCookiePlugin(cookieJar: TCookieJar): Plugin {
  return {
    onResponse({ request, response }): void {
      const cookies = cookieJar.get(request);
      if (!cookies) {
        return;
      }
      for (const cookie of cookies) {
        response.headers.append('set-cookie', cookie);
      }
      cookieJar.delete(request);
    },
  };
}
