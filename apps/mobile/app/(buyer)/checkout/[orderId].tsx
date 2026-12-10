import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { tokens } from '@eventos/design-tokens';
import { BaseAlert } from '@/components/atoms/BaseAlert';
import { BaseButton } from '@/components/atoms/BaseButton';
import { useCreatePaymentMutation } from '@/hooks/queries/useBuyerQueries';
import { useReservationStore } from '@/stores/reservation';

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: tokens.colors.surfacePage,
  },
  content: {
    padding: 16,
    gap: 14,
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
    color: tokens.colors.textPrimary,
  },
  row: {
    flexDirection: 'row',
    gap: 8,
  },
  box: {
    backgroundColor: tokens.colors.surfaceCard,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: tokens.colors.borderSubtle,
    padding: 16,
    gap: 8,
  },
  codeText: {
    fontSize: 13,
    color: tokens.colors.textSecondary,
  },
});

export default function BuyerCheckoutScreen(): React.JSX.Element {
  const router = useRouter();
  const { orderId } = useLocalSearchParams<{ orderId: string }>();
  const [method, setMethod] = useState<'PIX' | 'CARD'>('PIX');
  const paymentMutation = useCreatePaymentMutation();
  const clearReservation = useReservationStore((s) => s.CLEAR_RESERVATION);

  const handlePay = async (): Promise<void> => {
    if (!orderId) {
      return;
    }
    await paymentMutation.mutateAsync({ orderId, method });
    clearReservation();
  };

  const handleGoWallet = (): void => {
    router.replace('/(buyer)/wallet');
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      contentInsetAdjustmentBehavior="automatic"
    >
      <Text style={styles.title}>Checkout</Text>

      <View style={styles.row}>
        <BaseButton
          label="Pix"
          variant={method === 'PIX' ? 'primary' : 'secondary'}
          onPress={() => setMethod('PIX')}
        />
        <BaseButton
          label="Cartão"
          variant={method === 'CARD' ? 'primary' : 'secondary'}
          onPress={() => setMethod('CARD')}
        />
      </View>

      {paymentMutation.isError ? (
        <BaseAlert variant="error" message={paymentMutation.error.message} />
      ) : null}

      {paymentMutation.data ? (
        <View style={styles.box}>
          <BaseAlert variant="success" message={`Pagamento ${paymentMutation.data.status}`} />
          {paymentMutation.data.pixCopyPaste ? (
            <Text style={styles.codeText}>
              Pix Copia e Cola: {paymentMutation.data.pixCopyPaste}
            </Text>
          ) : null}
          <BaseButton label="Ver meus ingressos" onPress={handleGoWallet} />
        </View>
      ) : (
        <BaseButton
          label={method === 'PIX' ? 'Gerar Pix' : 'Pagar com Cartão'}
          loading={paymentMutation.isPending}
          onPress={() => void handlePay()}
        />
      )}
    </ScrollView>
  );
}
