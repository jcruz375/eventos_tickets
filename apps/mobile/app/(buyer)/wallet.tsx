import React, { useEffect, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { tokens } from '@eventos/design-tokens';
import { BaseAlert } from '@/components/atoms/BaseAlert';
import { TicketWalletCard } from '@/components/molecules/TicketWalletCard';
import { useMyTicketsQuery } from '@/hooks/queries/useBuyerQueries';
import {
  loadWalletTickets,
  saveWalletTickets,
  type ICachedWalletTicket,
} from '@/lib/wallet/offlineWalletStorage';

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: tokens.colors.surfacePage,
  },
  content: {
    padding: 16,
    gap: 16,
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
    color: tokens.colors.textPrimary,
  },
  emptyText: {
    fontSize: 16,
    color: tokens.colors.textSecondary,
  },
});

export default function BuyerWalletScreen(): React.JSX.Element {
  const router = useRouter();
  const [cachedTickets, setCachedTickets] = useState<ICachedWalletTicket[]>([]);
  const { data, isFetching, isError, refetch } = useMyTicketsQuery();

  useEffect(() => {
    void loadWalletTickets().then((stored) => {
      setCachedTickets(stored);
    });
  }, []);

  useEffect(() => {
    if (!data) {
      return;
    }
    const activeOrValid = data.filter((ticket) => ticket.status !== 'CANCELLED');
    setCachedTickets(activeOrValid);
    void saveWalletTickets(activeOrValid);
  }, [data]);

  const displayedTickets = data
    ? data.filter((ticket) => ticket.status !== 'CANCELLED')
    : cachedTickets;

  const handleRefresh = (): void => {
    void refetch();
  };

  const handleTransferPress = (ticketId: string): void => {
    router.push({ pathname: '/(buyer)/transfer/[ticketId]', params: { ticketId } });
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      contentInsetAdjustmentBehavior="automatic"
      refreshControl={<RefreshControl refreshing={isFetching} onRefresh={handleRefresh} />}
    >
      <Text style={styles.title}>Minha Carteira</Text>

      {isError && cachedTickets.length > 0 ? (
        <BaseAlert
          variant="info"
          message="Modo offline ativo: exibindo ingressos salvos localmente."
        />
      ) : null}

      {displayedTickets.length === 0 ? (
        <View>
          <Text style={styles.emptyText}>Você ainda não possui ingressos na carteira.</Text>
        </View>
      ) : (
        displayedTickets.map((ticket) => (
          <TicketWalletCard key={ticket.id} ticket={ticket} onPressTransfer={handleTransferPress} />
        ))
      )}
    </ScrollView>
  );
}
