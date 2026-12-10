import type { OfflineCheckinDb } from '@/lib/checkin/offlineCheckinDb';
import type {
  ISyncOfflineResponse,
  ISyncOfflineScanInput,
} from '@/hooks/queries/useStaffCheckinQueries';
import type { IStaffCheckinState } from '@/stores/staffCheckin/types';

export type TSyncBatchFn = (variables: {
  eventId: string;
  sinceCursor: string | null;
  scans: readonly ISyncOfflineScanInput[];
}) => Promise<ISyncOfflineResponse['syncOfflineCheckins']>;

export class StaffAutoSyncManager {
  private timer: ReturnType<typeof setInterval> | null = null;
  private isRunning = false;

  public constructor(
    private readonly db: OfflineCheckinDb,
    private readonly getState: () => IStaffCheckinState,
    private readonly syncFn: TSyncBatchFn,
    private readonly intervalMs: number = 10_000,
  ) {}

  public start(): void {
    if (this.timer) {
      return;
    }
    this.timer = setInterval(() => {
      void this.syncNow();
    }, this.intervalMs);
  }

  public stop(): void {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  public async onConnectivityChanged(isOnline: boolean): Promise<void> {
    const state = this.getState();
    const wasOffline = !state.IS_ONLINE;
    state.SET_ONLINE(isOnline);
    if (wasOffline && isOnline) {
      await this.syncNow();
    }
  }

  public async syncNow(): Promise<void> {
    const state = this.getState();
    if (!state.IS_ONLINE || !state.SELECTED_EVENT_ID || this.isRunning) {
      return;
    }

    this.isRunning = true;
    state.SET_SYNCING(true);

    try {
      const eventId = state.SELECTED_EVENT_ID;
      const pending = await this.db.getPendingScans(eventId);
      const response = await this.syncFn({
        eventId,
        sinceCursor: state.SYNC_CURSOR,
        scans: pending.map((item) => ({
          clientScanId: item.clientScanId,
          ticketId: item.ticketId,
          gateName: item.gateName,
          gateSectorId: item.gateSectorId,
          scannedAt: item.scannedAt,
        })),
      });

      if (pending.length > 0) {
        await this.db.removeSyncedScans(pending.map((item) => item.clientScanId));
      }
      if (response.deltaTickets.length > 0) {
        await this.db.applyDeltaTickets(response.deltaTickets);
      }
      if (response.conflicts.length > 0) {
        state.ADD_CONFLICTS(response.conflicts);
      }

      const stats = await this.db.getBundleStats(eventId);
      state.SET_BUNDLE_STATS({
        totalTickets: stats.totalTickets,
        pendingSyncCount: stats.pendingSyncCount,
        lastSyncedAt: response.nextCursor,
        syncCursor: response.nextCursor,
      });
    } finally {
      this.isRunning = false;
      this.getState().SET_SYNCING(false);
    }
  }
}
