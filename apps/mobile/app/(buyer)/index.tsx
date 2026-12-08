import { tokens } from '@eventos/design-tokens';
import type { ReactElement } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { BaseButton } from '@/components/atoms/BaseButton';
import { useLogoutMutation } from '@/hooks/queries/useAuthQueries';
import { useSessionStore } from '@/stores/session';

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
  },
  meta: {
    fontSize: 14,
    color: tokens.colors.textSecondary,
  },
});

export default function BuyerHomeScreen(): ReactElement {
  const user = useSessionStore((state) => state.USER);
  const logoutMutation = useLogoutMutation();

  const userName: string = user?.name ?? 'Comprador';
  const userCpf: string = user?.cpfMasked ?? '';
  const userRole: string = user?.role ?? 'BUYER';

  const handleLogout = (): void => {
    logoutMutation.mutate();
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Área do Comprador</Text>
      <Text style={styles.meta}>Titular: {userName}</Text>
      <Text style={styles.meta}>CPF: {userCpf}</Text>
      <Text style={styles.meta}>Perfil: {userRole}</Text>
      <BaseButton
        label="Sair"
        variant="secondary"
        isDisabled={logoutMutation.isPending}
        onPress={handleLogout}
      />
    </View>
  );
}
