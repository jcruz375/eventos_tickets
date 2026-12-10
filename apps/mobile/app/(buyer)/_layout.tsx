import React from 'react';
import { Stack } from 'expo-router';
import { tokens } from '@eventos/design-tokens';

export default function BuyerLayout(): React.JSX.Element {
  return (
    <Stack
      screenOptions={{
        headerTransparent: false,
        headerStyle: { backgroundColor: tokens.colors.surfaceCard },
        headerTintColor: tokens.colors.textPrimary,
        contentStyle: { backgroundColor: tokens.colors.surfacePage },
      }}
    >
      <Stack.Screen name="index" options={{ title: 'Eventos' }} />
      <Stack.Screen name="wallet" options={{ title: 'Minha Carteira' }} />
      <Stack.Screen name="waiting-room" options={{ title: 'Sala de Espera' }} />
      <Stack.Screen name="events/[slug]" options={{ title: 'Detalhes do Evento' }} />
      <Stack.Screen name="checkout/[orderId]" options={{ title: 'Checkout' }} />
      <Stack.Screen name="transfer/[ticketId]" options={{ title: 'Transferir Ingresso' }} />
    </Stack>
  );
}
