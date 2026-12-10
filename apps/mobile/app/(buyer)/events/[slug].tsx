import React, { useEffect, useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { tokens } from '@eventos/design-tokens';
import { BaseAlert } from '@/components/atoms/BaseAlert';
import { BaseButton } from '@/components/atoms/BaseButton';
import { SectorMap } from '@/components/organisms/SectorMap';
import {
  useCancelReservationMutation,
  useEventDetailQuery,
  useReserveTicketsMutation,
} from '@/hooks/queries/useBuyerQueries';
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
  meta: {
    fontSize: 14,
    color: tokens.colors.textSecondary,
  },
  row: {
    flexDirection: 'row',
    gap: 8,
  },
  timerBox: {
    backgroundColor: tokens.colors.surfaceCard,
    borderWidth: 1,
    borderColor: tokens.colors.brandPrimary,
    borderRadius: 10,
    padding: 12,
    gap: 8,
  },
  timerText: {
    fontSize: 15,
    fontWeight: '700',
    color: tokens.colors.brandPrimary,
  },
});

export default function BuyerEventDetailScreen(): React.JSX.Element {
  const router = useRouter();
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const { data: event, isLoading, isError, error } = useEventDetailQuery(slug ?? '');
  const reserveMutation = useReserveTicketsMutation();
  const cancelMutation = useCancelReservationMutation();

  const selectedSectorId = useReservationStore((s) => s.SELECTED_SECTOR_ID);
  const selectedSeatIds = useReservationStore((s) => s.SELECTED_SEAT_IDS);
  const pricingTier = useReservationStore((s) => s.PRICING_TIER);
  const activeOrderId = useReservationStore((s) => s.ACTIVE_ORDER_ID);
  const expiresAt = useReservationStore((s) => s.EXPIRES_AT);
  const selectSector = useReservationStore((s) => s.SELECT_SECTOR);
  const toggleSeat = useReservationStore((s) => s.TOGGLE_SEAT);
  const setPricingTier = useReservationStore((s) => s.SET_PRICING_TIER);
  const setActiveOrder = useReservationStore((s) => s.SET_ACTIVE_ORDER);
  const clearReservation = useReservationStore((s) => s.CLEAR_RESERVATION);

  const [remainingSeconds, setRemainingSeconds] = useState<number>(0);

  useEffect(() => {
    if (!expiresAt) {
      setRemainingSeconds(0);
      return;
    }
    const update = (): void => {
      const diff = Math.max(0, Math.floor((new Date(expiresAt).getTime() - Date.now()) / 1000));
      setRemainingSeconds(diff);
    };
    update();
    const interval = setInterval(update, 1000);
    return () => clearInterval(interval);
  }, [expiresAt]);

  const selectedSector = useMemo(
    () => event?.sectors.find((s) => s.id === selectedSectorId) ?? null,
    [event, selectedSectorId],
  );

  const handleReserve = async (): Promise<void> => {
    if (!event || !selectedSector) {
      return;
    }
    const items =
      selectedSector.kind === 'SEATED'
        ? selectedSeatIds.map((seatId) => ({
            sectorId: selectedSector.id,
            seatId,
            pricingTier,
          }))
        : [{ sectorId: selectedSector.id, seatId: null, pricingTier }];

    if (items.length === 0) {
      return;
    }
    const order = await reserveMutation.mutateAsync({
      eventId: event.id,
      items,
    });
    setActiveOrder(order.id, order.expiresAt);
  };

  const handleCancelOrder = async (): Promise<void> => {
    if (!activeOrderId) {
      return;
    }
    await cancelMutation.mutateAsync({ orderId: activeOrderId });
    clearReservation();
  };

  const handleGoToCheckout = (): void => {
    if (!activeOrderId) {
      return;
    }
    router.push({ pathname: '/(buyer)/checkout/[orderId]', params: { orderId: activeOrderId } });
  };

  if (isError) {
    return (
      <View style={[styles.container, styles.content]}>
        <BaseAlert
          variant="error"
          message={error instanceof Error ? error.message : 'Erro ao carregar evento.'}
        />
      </View>
    );
  }

  if (isLoading) {
    return (
      <View style={[styles.container, styles.content]}>
        <Text style={styles.meta}>Carregando evento...</Text>
      </View>
    );
  }

  if (!event) {
    return (
      <View style={[styles.container, styles.content]}>
        <BaseAlert variant="warning" message={`Evento não encontrado (${slug ?? 'sem slug'}).`} />
      </View>
    );
  }

  const mm = String(Math.floor(remainingSeconds / 60)).padStart(2, '0');
  const ss = String(remainingSeconds % 60).padStart(2, '0');

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      contentInsetAdjustmentBehavior="automatic"
    >
      <Text style={styles.title}>{event.title}</Text>
      <Text style={styles.meta}>
        {event.venueName} · {new Date(event.startsAt).toLocaleString('pt-BR')}
      </Text>

      {reserveMutation.isError ? (
        <BaseAlert variant="error" message={reserveMutation.error.message} />
      ) : null}

      {activeOrderId ? (
        <View style={styles.timerBox}>
          <Text style={styles.timerText}>
            Reserva ativa · Expira em {mm}:{ss}
          </Text>
          <View style={styles.row}>
            <BaseButton label="Ir para Checkout" onPress={handleGoToCheckout} />
            <BaseButton
              label="Cancelar"
              variant="secondary"
              onPress={() => void handleCancelOrder()}
            />
          </View>
        </View>
      ) : null}

      <View style={styles.row}>
        <BaseButton
          label="Inteira"
          variant={pricingTier === 'FULL' ? 'primary' : 'secondary'}
          onPress={() => setPricingTier('FULL')}
        />
        <BaseButton
          label="Meia-entrada"
          variant={pricingTier === 'HALF' ? 'primary' : 'secondary'}
          onPress={() => setPricingTier('HALF')}
        />
      </View>

      <SectorMap
        sectors={event.sectors}
        selectedSectorId={selectedSectorId}
        selectedSeatIds={selectedSeatIds}
        onSelectSector={selectSector}
        onToggleSeat={toggleSeat}
      />

      <BaseButton
        label="Reservar ingressos"
        loading={reserveMutation.isPending}
        disabled={
          !selectedSector || (selectedSector.kind === 'SEATED' && selectedSeatIds.length === 0)
        }
        onPress={() => void handleReserve()}
      />
    </ScrollView>
  );
}
