'use client';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useEffect, useState, type ReactElement, type ReactNode } from 'react';
import { useMeQuery } from '@/hooks/queries/useAuthQueries';
import { useSessionStore } from '@/stores/session';

export interface IAppProvidersProps {
  children: ReactNode;
}

const DEFAULT_STALE_TIME_MS = 30_000;

function SessionHydrator(): null {
  const setSession = useSessionStore((state) => state.SET_SESSION);
  const clearSession = useSessionStore((state) => state.CLEAR_SESSION);
  const { data, isSuccess, isError } = useMeQuery(true);

  useEffect((): void => {
    if (isSuccess && data) {
      setSession(data);
    } else if (isError) {
      clearSession();
    }
  }, [isSuccess, isError, data, setSession, clearSession]);

  return null;
}

export function AppProviders({ children }: IAppProvidersProps): ReactElement {
  const [queryClient] = useState<QueryClient>(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: DEFAULT_STALE_TIME_MS,
            refetchOnWindowFocus: false,
          },
        },
      }),
  );

  return (
    <QueryClientProvider client={queryClient}>
      <SessionHydrator />
      {children}
    </QueryClientProvider>
  );
}
