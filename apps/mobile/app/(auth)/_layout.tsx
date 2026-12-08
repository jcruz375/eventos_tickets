import { Stack } from 'expo-router';
import type { ReactElement } from 'react';

export default function AuthLayout(): ReactElement {
  return (
    <Stack>
      <Stack.Screen name="index" options={{ title: 'Entrar' }} />
      <Stack.Screen name="register" options={{ title: 'Criar conta' }} />
    </Stack>
  );
}
