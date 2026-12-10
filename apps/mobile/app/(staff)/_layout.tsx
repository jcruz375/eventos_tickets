import { Stack } from 'expo-router';
import type { ReactElement } from 'react';

export default function StaffLayout(): ReactElement {
  return (
    <Stack>
      <Stack.Screen name="index" options={{ title: 'Portaria / Staff' }} />
      <Stack.Screen name="scanner" options={{ title: 'Scanner de Ingressos' }} />
      <Stack.Screen name="conflicts" options={{ title: 'Alertas & Sincronização' }} />
    </Stack>
  );
}
