import { tokens } from '@eventos/design-tokens';
import type { ReactElement } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 12,
    padding: 24,
    backgroundColor: tokens.colors.surfaceBackground,
  },
  label: {
    fontSize: 16,
    color: tokens.colors.textSecondary,
  },
});

export default function MobileBootScreen(): ReactElement {
  return (
    <View style={styles.container}>
      <ActivityIndicator size="large" color={tokens.colors.brandPrimary} />
      <Text style={styles.label}>Carregando sessão...</Text>
    </View>
  );
}
