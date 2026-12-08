import { QueryClient, QueryClientProvider, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState, type ReactElement, type ReactNode } from 'react';
import { useMeQuery } from '@/hooks/queries/useAuthQueries';
import { secureTokenStorage } from '@/lib/auth/tokenStorage';
import { setMobileSessionInvalidatedHandler } from '@/lib/graphql/client';
import { useSessionStore } from '@/stores/session';

export interface IAppProvidersProps {
  children: ReactNode;
}

const DEFAULT_STALE_TIME_MS = 30_000;

function SessionHydrator(): null {
  const queryClient = useQueryClient();
  const setSession = useSessionStore((state) => state.SET_SESSION);
  const clearSession = useSessionStore((state) => state.CLEAR_SESSION);
  const [hasCheckedStorage, setHasCheckedStorage] = useState<boolean>(false);
  const [hasStoredTokens, setHasStoredTokens] = useState<boolean>(false);

  useEffect((): (() => void) => {
    setMobileSessionInvalidatedHandler((): void => {
      clearSession();
      queryClient.clear();
    });

    return (): void => {
      setMobileSessionInvalidatedHandler(null);
    };
  }, [clearSession, queryClient]);

  useEffect((): (() => void) => {
    let isMounted = true;
    secureTokenStorage
      .getTokens()
      .then((tokens): void => {
        if (!isMounted) {
          return;
        }
        if (tokens) {
          setHasStoredTokens(true);
        } else {
          clearSession();
        }
        setHasCheckedStorage(true);
      })
      .catch((): void => {
        if (!isMounted) {
          return;
        }
        clearSession();
        setHasCheckedStorage(true);
      });

    return (): void => {
      isMounted = false;
    };
  }, [clearSession]);

  const { data, isSuccess, isError } = useMeQuery(hasCheckedStorage && hasStoredTokens);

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
