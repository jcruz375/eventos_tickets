import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { tokens } from '@eventos/design-tokens';
import { BaseAlert } from '@/components/atoms/BaseAlert';
import { BaseButton } from '@/components/atoms/BaseButton';
import { BaseInput } from '@/components/atoms/BaseInput';
import { useTransferTicketMutation } from '@/hooks/queries/useBuyerQueries';
import { removeWalletTicket } from '@/lib/wallet/offlineWalletStorage';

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
  hint: {
    fontSize: 13,
    color: tokens.colors.textSecondary,
  },
});

export default function TransferTicketScreen(): React.JSX.Element {
  const router = useRouter();
  const { ticketId } = useLocalSearchParams<{ ticketId: string }>();
  const [mode, setMode] = useState<'EMAIL' | 'CPF'>('EMAIL');
  const [recipientValue, setRecipientValue] = useState<string>('');
  const transferMutation = useTransferTicketMutation();

  const handleSubmit = async (): Promise<void> => {
    if (!ticketId || !recipientValue.trim()) {
      return;
    }
    await transferMutation.mutateAsync({
      ticketId,
      recipientEmail: mode === 'EMAIL' ? recipientValue.trim() : undefined,
      recipientCpf: mode === 'CPF' ? recipientValue.trim() : undefined,
    });
    await removeWalletTicket(ticketId);
    router.replace('/(buyer)/wallet');
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      contentInsetAdjustmentBehavior="automatic"
    >
      <Text style={styles.title}>Transferir Ingresso</Text>

      <BaseAlert
        variant="warning"
        message="Atenção: a transferência nominal é irreversível. O QR Code atual será invalidado imediatamente."
      />

      <View style={styles.row}>
        <BaseButton
          label="Por E-mail"
          variant={mode === 'EMAIL' ? 'primary' : 'secondary'}
          onPress={() => setMode('EMAIL')}
        />
        <BaseButton
          label="Por CPF"
          variant={mode === 'CPF' ? 'primary' : 'secondary'}
          onPress={() => setMode('CPF')}
        />
      </View>

      <BaseInput
        label={mode === 'EMAIL' ? 'E-mail do destinatário' : 'CPF do destinatário'}
        value={recipientValue}
        onChangeText={setRecipientValue}
        placeholder={mode === 'EMAIL' ? 'amigo@exemplo.com' : '000.000.000-00'}
        autoCapitalize="none"
        keyboardType={mode === 'EMAIL' ? 'email-address' : 'numeric'}
      />

      <Text style={styles.hint}>
        O destinatário precisa ter cadastro na plataforma e respeitar o limite de ingressos por CPF.
      </Text>

      {transferMutation.isError ? (
        <BaseAlert variant="error" message={transferMutation.error.message} />
      ) : null}

      <BaseButton
        label="Confirmar transferência"
        loading={transferMutation.isPending}
        disabled={!recipientValue.trim()}
        onPress={() => void handleSubmit()}
      />
    </ScrollView>
  );
}
