'use client';

import type { UserRole } from '@eventos/graphql';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, type ReactElement, type ReactNode } from 'react';
import { BaseAlert } from '@/components/atoms/BaseAlert';
import { useSessionStore } from '@/stores/session';

export interface IRoleGuardProps {
  allowedRoles: readonly UserRole[];
  children: ReactNode;
}

export function RoleGuard({ allowedRoles, children }: IRoleGuardProps): ReactElement {
  const router = useRouter();
  const pathname = usePathname();
  const user = useSessionStore((state) => state.USER);
  const isAuthenticated = useSessionStore((state) => state.IS_AUTHENTICATED);
  const isHydrated = useSessionStore((state) => state.IS_HYDRATED);

  const isGuest: boolean = isHydrated && (!isAuthenticated || !user);
  const hasPermission: boolean = Boolean(
    isHydrated && isAuthenticated && user && allowedRoles.includes(user.role),
  );

  useEffect((): void => {
    if (isGuest) {
      const nextParam = encodeURIComponent(pathname || '/');
      router.replace(`/login?next=${nextParam}`);
    }
  }, [isGuest, pathname, router]);

  if (!isHydrated || isGuest) {
    return (
      <BaseAlert variant="info" title="Verificando acesso" message="Validando sua sessão..." />
    );
  }

  if (!hasPermission) {
    return (
      <BaseAlert
        variant="danger"
        title="Acesso restrito"
        message="Sua conta não possui permissão para acessar esta área."
      />
    );
  }

  return <>{children}</>;
}
