export const SECURE_STORAGE_KEYS = {
  ACCESS_TOKEN: 'eventos_access_token',
  REFRESH_TOKEN: 'eventos_refresh_token',
} as const;

interface IGlobalWithProcess {
  process?: {
    env?: Record<string, string | undefined>;
  };
}

export const MOBILE_API_BASE_URL: string =
  (globalThis as IGlobalWithProcess).process?.env?.EXPO_PUBLIC_API_URL ?? 'http://localhost:4000';

export const MOBILE_GRAPHQL_ENDPOINT = `${MOBILE_API_BASE_URL}/graphql`;
