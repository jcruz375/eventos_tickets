import { tokens } from '@eventos/design-tokens';
import { type ReactElement, useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { ConflictAlertsPanel } from '@/components/organisms/ConflictAlertsPanel';
import { ScanFeedbackOverlay } from '@/components/organisms/ScanFeedbackOverlay';
import { StaffCameraScanner } from '@/components/organisms/StaffCameraScanner';
import { syncOfflineCheckinsBatch } from '@/hooks/queries/useStaffCheckinQueries';
import { StaffAutoSyncManager } from '@/lib/checkin/autoSyncManager';
import { validateTicketLocally } from '@/lib/checkin/localScannerValidator';
import { offlineCheckinDb } from '@/lib/checkin/offlineCheckinDb';
import { triggerScanSensoryFeedback } from '@/lib/checkin/sensoryFeedback';
import { useStaffCheckinStore } from '@/stores/staffCheckin';

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
    gap: 12,
    backgroundColor: tokens.colors.surfaceBackground,
  },
  header: {
    fontSize: 14,
    fontWeight: '600',
    color: tokens.colors.textSecondary,
  },
});

export default function StaffScannerScreen(): ReactElement {
  const eventId = useStaffCheckinStore((state) => state.SELECTED_EVENT_ID);
  const gateSectorId = useStaffCheckinStore((state) => state.GATE_SECTOR_ID);
  const gateName = useStaffCheckinStore((state) => state.GATE_NAME);
  const gateSectorName = useStaffCheckinStore((state) => state.GATE_SECTOR_NAME);
  const isOnline = useStaffCheckinStore((state) => state.IS_ONLINE);
  const pendingCount = useStaffCheckinStore((state) => state.PENDING_SYNC_COUNT);
  const feedback = useStaffCheckinStore((state) => state.LAST_SCAN_FEEDBACK);
  const conflicts = useStaffCheckinStore((state) => state.CONFLICTS);

  useEffect(() => {
    const manager = new StaffAutoSyncManager(
      offlineCheckinDb,
      () => useStaffCheckinStore.getState(),
      syncOfflineCheckinsBatch,
      10_000,
    );
    manager.start();
    return () => {
      manager.stop();
    };
  }, []);

  const handleQrScanned = async (qrPayload: string): Promise<void> => {
    if (!eventId || !gateSectorId) {
      return;
    }
    const result = await validateTicketLocally(offlineCheckinDb, {
      qrPayload,
      eventId,
      gateSectorId,
      gateName,
    });
    useStaffCheckinStore.getState().SET_LAST_SCAN_FEEDBACK(result);
    const stats = await offlineCheckinDb.getBundleStats(eventId);
    useStaffCheckinStore.getState().SET_BUNDLE_STATS({
      totalTickets: stats.totalTickets,
      pendingSyncCount: stats.pendingSyncCount,
    });
    await triggerScanSensoryFeedback(result.color);
  };

  const handleDismissFeedback = (): void => {
    useStaffCheckinStore.getState().SET_LAST_SCAN_FEEDBACK(null);
  };

  return (
    <View style={styles.container}>
      <Text style={styles.header}>
        {gateName} ({gateSectorName ?? 'Setor'}) · {isOnline ? 'Online' : 'Offline'} · Pendentes:{' '}
        {pendingCount}
      </Text>
      <StaffCameraScanner
        onQrScanned={(payload) => void handleQrScanned(payload)}
        isPaused={feedback !== null}
      />
      {conflicts.length > 0 ? <ConflictAlertsPanel conflicts={conflicts.slice(0, 2)} /> : null}
      <ScanFeedbackOverlay feedback={feedback} onDismiss={handleDismissFeedback} />
    </View>
  );
}
