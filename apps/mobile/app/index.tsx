import { tokens } from '@eventos/design-tokens';
import { useRouter } from 'expo-router';
import type { ReactElement } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { BaseButton } from '@/components/atoms/BaseButton';

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    padding: 24,
    gap: 12,
    backgroundColor: tokens.colors.surfaceBackground,
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
    color: tokens.colors.textPrimary,
    marginBottom: 8,
  },
});

export default function MobileHubScreen(): ReactElement {
  const router = useRouter();

  const handleGoAuth = (): void => {
    router.push('/(auth)');
  };

  const handleGoBuyer = (): void => {
    router.push('/(buyer)');
  };

  const handleGoStaff = (): void => {
    router.push('/(staff)');
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Eventos Mobile — Sistema Online</Text>
      <BaseButton label="Autenticação" onPress={handleGoAuth} />
      <BaseButton label="Experiência Comprador" onPress={handleGoBuyer} />
      <BaseButton label="Portaria / Staff" variant="secondary" onPress={handleGoStaff} />
    </View>
  );
}
