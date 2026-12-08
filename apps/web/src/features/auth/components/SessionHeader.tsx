'use client';

import type { ReactElement } from 'react';
import { TheHeader, type IHeaderUser } from '@/components/organisms/TheHeader';
import { useLogoutMutation } from '@/hooks/queries/useAuthQueries';
import { useSessionStore } from '@/stores/session';

export function SessionHeader(): ReactElement {
  const user = useSessionStore((state) => state.USER);
  const isHydrated = useSessionStore((state) => state.IS_HYDRATED);
  const logoutMutation = useLogoutMutation();

  const headerUser: IHeaderUser | null = user ? { name: user.name, role: user.role } : null;

  const handleLogout = (): void => {
    logoutMutation.mutate();
  };

  return <TheHeader user={headerUser} isLoading={!isHydrated} onLogout={handleLogout} />;
}
