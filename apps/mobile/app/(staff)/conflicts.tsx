import { tokens } from '@eventos/design-tokens';
import type { ReactElement } from 'react';
import { ScrollView, StyleSheet, Text } from 'react-native';
import { BaseButton } from '@/components/atoms/BaseButton';
import { ConflictAlertsPanel } from '@/components/organisms/ConflictAlertsPanel';
import { syncOfflineCheckinsBatch } from '@/hooks/queries/useStaffCheckinQueries';
import { StaffAutoSyncManager } from '@/lib/checkin/autoSyncManager';
import { offlineCheckinDb } from '@/lib/checkin/offlineCheckinDb';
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
  meta: {
    fontSize: 14,
    color: tokens.colors.textSecondary,
  },
});

export default function StaffConflictsScreen(): ReactElement {
  const conflicts = useStaffCheckinStore((state) => state.CONFLICTS);
  const pendingCount = useStaffCheckinStore((state) => state.PENDING_SYNC_COUNT);
  const isSyncing = useStaffCheckinStore((state) => state.IS_SYNCING);
  const isOnline = useStaffCheckinStore((state) => state.IS_ONLINE);

  const handleSync = async (): Promise<void> => {
    const manager = new StaffAutoSyncManager(
      offlineCheckinDb,
      () => useStaffCheckinStore.getState(),
      syncOfflineCheckinsBatch,
    );
    await manager.syncNow();
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      contentInsetAdjustmentBehavior="automatic"
    >
      <Text style={styles.meta}>Pendentes na fila de sync: {pendingCount}</Text>
      <BaseButton
        label={isSyncing ? 'Sincronizando...' : 'Sincronizar Lote'}
        isDisabled={!isOnline || isSyncing}
        onPress={() => void handleSync()}
      />
      <ConflictAlertsPanel conflicts={conflicts} />
    </ScrollView>
  );
}
