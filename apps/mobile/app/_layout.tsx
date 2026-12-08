import { Stack, useRouter, useSegments } from 'expo-router';
import { useEffect, type ReactElement } from 'react';
import { resolveAuthRedirect } from '@/features/auth/routeGuard';
import { AppProviders } from '@/providers/AppProviders';
import { useSessionStore } from '@/stores/session';

function AuthRouteGate(): ReactElement {
  const router = useRouter();
  const segments = useSegments();
  const user = useSessionStore((state) => state.USER);
  const isHydrated = useSessionStore((state) => state.IS_HYDRATED);

  useEffect((): void => {
    const redirectTarget = resolveAuthRedirect({
      isHydrated,
      user,
      segments,
    });
    if (redirectTarget) {
      router.replace(redirectTarget);
    }
  }, [isHydrated, user, segments, router]);

  return <Stack screenOptions={{ headerShown: true }} />;
}

export default function RootLayout(): ReactElement {
  return (
    <AppProviders>
      <AuthRouteGate />
    </AppProviders>
  );
}
