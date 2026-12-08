import { UserRole } from '@eventos/graphql';
import type { ISessionUser } from '@/stores/session';

export interface IRouteGuardInput {
  isHydrated: boolean;
  user: ISessionUser | null;
  segments: readonly string[];
}

export type TAuthRedirectTarget = '/(auth)' | '/(buyer)' | '/(staff)' | null;

function resolveHomeForRole(role: UserRole): '/(buyer)' | '/(staff)' {
  return role === UserRole.Staff ? '/(staff)' : '/(buyer)';
}

export function resolveAuthRedirect(input: IRouteGuardInput): TAuthRedirectTarget {
  if (!input.isHydrated) {
    return null;
  }

  const rootSegment = input.segments[0];

  if (!input.user) {
    return rootSegment === '(auth)' ? null : '/(auth)';
  }

  const expectedHome = resolveHomeForRole(input.user.role);

  if (!rootSegment || rootSegment === '(auth)') {
    return expectedHome;
  }

  if (input.user.role === UserRole.Staff && rootSegment !== '(staff)') {
    return '/(staff)';
  }

  if (input.user.role !== UserRole.Staff && rootSegment === '(staff)') {
    return '/(buyer)';
  }

  return null;
}
