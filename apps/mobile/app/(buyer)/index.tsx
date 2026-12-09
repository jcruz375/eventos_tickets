import React from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { tokens } from '@eventos/design-tokens';
import { BaseAlert } from '@/components/atoms/BaseAlert';
import { BaseButton } from '@/components/atoms/BaseButton';
import { usePublishedEventsQuery } from '@/hooks/queries/useBuyerQueries';

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: tokens.colors.surfacePage,
  },
  content: {
    padding: 16,
    gap: 12,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
    color: tokens.colors.textPrimary,
  },
  card: {
    backgroundColor: tokens.colors.surfaceCard,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: tokens.colors.borderSubtle,
    padding: 16,
    gap: 6,
  },
  cardTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: tokens.colors.textPrimary,
  },
  cardMeta: {
    fontSize: 13,
    color: tokens.colors.textSecondary,
  },
  emptyText: {
    fontSize: 15,
    color: tokens.colors.textSecondary,
  },
});

export default function BuyerHomeScreen(): React.JSX.Element {
  const router = useRouter();
  const { data: events, isFetching, isError, error, refetch } = usePublishedEventsQuery();

  const handleOpenWallet = (): void => {
    router.push('/(buyer)/wallet');
  };

  const handleOpenEvent = (slug: string): void => {
    router.push({ pathname: '/(buyer)/events/[slug]', params: { slug } });
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      contentInsetAdjustmentBehavior="automatic"
      refreshControl={<RefreshControl refreshing={isFetching} onRefresh={() => void refetch()} />}
    >
      <View style={styles.headerRow}>
        <Text style={styles.title}>Eventos</Text>
        <BaseButton label="Minha Carteira" variant="secondary" onPress={handleOpenWallet} />
      </View>

      {isError ? (
        <BaseAlert
          variant="error"
          message={error instanceof Error ? error.message : 'Erro ao carregar eventos.'}
        />
      ) : null}

      {!events || events.length === 0 ? (
        <Text style={styles.emptyText}>Nenhum evento publicado no momento.</Text>
      ) : (
        events.map((event) => (
          <Pressable key={event.id} style={styles.card} onPress={() => handleOpenEvent(event.slug)}>
            <Text style={styles.cardTitle}>{event.title}</Text>
            <Text style={styles.cardMeta}>{event.venueName}</Text>
            <Text style={styles.cardMeta}>{new Date(event.startsAt).toLocaleString('pt-BR')}</Text>
          </Pressable>
        ))
      )}
    </ScrollView>
  );
}
