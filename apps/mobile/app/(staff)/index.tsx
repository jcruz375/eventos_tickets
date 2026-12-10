import { tokens } from '@eventos/design-tokens';
import { useRouter } from 'expo-router';
import { type ReactElement, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { BaseButton } from '@/components/atoms/BaseButton';
import {
  syncOfflineCheckinsBatch,
  useDownloadCheckinBundleMutation,
  useStaffEventsQuery,
} from '@/hooks/queries/useStaffCheckinQueries';
import { useLogoutMutation } from '@/hooks/queries/useAuthQueries';
import { StaffAutoSyncManager } from '@/lib/checkin/autoSyncManager';
import { offlineCheckinDb } from '@/lib/checkin/offlineCheckinDb';
import { useSessionStore } from '@/stores/session';
import { useStaffCheckinStore } from '@/stores/staffCheckin';

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: tokens.colors.surfaceBackground,
  },
  content: {
    padding: 20,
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
  card: {
    padding: 14,
    borderRadius: 10,
    backgroundColor: tokens.colors.surfaceCard,
    gap: 8,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: tokens.colors.textPrimary,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: tokens.colors.borderDefault,
  },
  chipSelected: {
    borderColor: tokens.colors.brandPrimary,
    backgroundColor: tokens.colors.brandPrimary,
  },
  chipText: {
    color: tokens.colors.textPrimary,
    fontSize: 13,
  },
  chipTextSelected: {
    color: '#ffffff',
    fontWeight: '700',
  },
  input: {
    borderWidth: 1,
    borderColor: tokens.colors.borderDefault,
    borderRadius: 8,
    padding: 10,
    color: tokens.colors.textPrimary,
  },
});

export default function StaffHomeScreen(): ReactElement {
  const router = useRouter();
  const user = useSessionStore((state) => state.USER);
  const logoutMutation = useLogoutMutation();
  const eventsQuery = useStaffEventsQuery();
  const downloadBundleMutation = useDownloadCheckinBundleMutation();

  const selectedEventId = useStaffCheckinStore((state) => state.SELECTED_EVENT_ID);
  const selectedSectorId = useStaffCheckinStore((state) => state.GATE_SECTOR_ID);
  const gateName = useStaffCheckinStore((state) => state.GATE_NAME);
  const isOnline = useStaffCheckinStore((state) => state.IS_ONLINE);
  const isSyncing = useStaffCheckinStore((state) => state.IS_SYNCING);
  const lastSyncedAt = useStaffCheckinStore((state) => state.LAST_SYNCED_AT);
  const totalTickets = useStaffCheckinStore((state) => state.TOTAL_TICKETS);
  const pendingCount = useStaffCheckinStore((state) => state.PENDING_SYNC_COUNT);
  const conflictsCount = useStaffCheckinStore((state) => state.CONFLICTS.length);

  const [gateInput, setGateInput] = useState(gateName);

  const events = eventsQuery.data ?? [];
  const activeEvent = events.find((e) => e.id === selectedEventId) ?? events[0] ?? null;

  const handleSelectSector = (sectorId: string, sectorName: string): void => {
    if (!activeEvent) {
      return;
    }
    useStaffCheckinStore.getState().SET_EVENT_AND_GATE({
      eventId: activeEvent.id,
      eventTitle: activeEvent.title,
      gateName: gateInput.trim() || 'Portão A',
      gateSectorId: sectorId,
      gateSectorName: sectorName,
    });
  };

  const handleDownloadBundle = async (): Promise<void> => {
    if (!activeEvent) {
      return;
    }
    const bundle = await downloadBundleMutation.mutateAsync(activeEvent.id);
    await offlineCheckinDb.saveBundle(bundle.tickets);
    const stats = await offlineCheckinDb.getBundleStats(activeEvent.id);
    useStaffCheckinStore.getState().SET_BUNDLE_STATS({
      totalTickets: stats.totalTickets,
      pendingSyncCount: stats.pendingSyncCount,
      lastSyncedAt: bundle.generatedAt,
      syncCursor: bundle.generatedAt,
    });
  };

  const handleSyncNow = async (): Promise<void> => {
    const manager = new StaffAutoSyncManager(
      offlineCheckinDb,
      () => useStaffCheckinStore.getState(),
      syncOfflineCheckinsBatch,
    );
    await manager.syncNow();
  };

  const handleToggleOnline = (): void => {
    useStaffCheckinStore.getState().SET_ONLINE(!isOnline);
  };

  const handleLogout = (): void => {
    logoutMutation.mutate();
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      contentInsetAdjustmentBehavior="automatic"
    >
      <Text style={styles.title}>Portaria — {user?.name ?? 'Staff'}</Text>
      <Text style={styles.meta}>
        Status: {isOnline ? 'Online' : 'Offline (Modo Avião)'} · Pendentes: {pendingCount} ·
        Conflitos: {conflictsCount}
      </Text>
      <Text style={styles.meta}>
        Base local: {totalTickets} ingressos · Última sync: {lastSyncedAt ?? 'Nunca'}
      </Text>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>1. Evento e Setor do Portão</Text>
        <TextInput
          style={styles.input}
          value={gateInput}
          onChangeText={setGateInput}
          placeholder="Nome do portão (ex.: Portão A)"
        />
        {activeEvent ? (
          <View style={styles.chipRow}>
            {activeEvent.sectors.map((sector) => {
              const isSelected = sector.id === selectedSectorId;
              return (
                <Pressable
                  key={sector.id}
                  style={[styles.chip, isSelected ? styles.chipSelected : null]}
                  onPress={() => handleSelectSector(sector.id, sector.name)}
                >
                  <Text style={[styles.chipText, isSelected ? styles.chipTextSelected : null]}>
                    {sector.name}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        ) : (
          <Text style={styles.meta}>Carregando eventos...</Text>
        )}
      </View>

      <BaseButton
        label={downloadBundleMutation.isPending ? 'Baixando base...' : 'Baixar Base Offline'}
        isDisabled={!activeEvent || downloadBundleMutation.isPending}
        onPress={() => void handleDownloadBundle()}
      />
      <BaseButton
        label="Abrir Scanner"
        isDisabled={!selectedEventId || !selectedSectorId}
        onPress={() => router.push('/(staff)/scanner')}
      />
      <BaseButton
        label={isSyncing ? 'Sincronizando...' : `Sincronizar Agora (${pendingCount})`}
        variant="secondary"
        isDisabled={!isOnline || isSyncing}
        onPress={() => void handleSyncNow()}
      />
      <BaseButton
        label={`Conflitos (${conflictsCount})`}
        variant="secondary"
        onPress={() => router.push('/(staff)/conflicts')}
      />
      <BaseButton
        label={isOnline ? 'Simular Offline' : 'Voltar Online'}
        variant="secondary"
        onPress={handleToggleOnline}
      />
      <BaseButton
        label="Sair"
        variant="secondary"
        isDisabled={logoutMutation.isPending}
        onPress={handleLogout}
      />
    </ScrollView>
  );
}
