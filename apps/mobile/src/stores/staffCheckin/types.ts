import type { ILocalScanOutput } from '@/lib/checkin/localScannerValidator';

export interface IStaffConflictAlert {
  id: string;
  eventId: string;
  ticketId: string;
  firstGate: string;
  firstScannedAt: string;
  secondGate: string;
  secondScannedAt: string;
  detectedAt: string;
}

export interface IStaffCheckinState {
  SELECTED_EVENT_ID: string | null;
  SELECTED_EVENT_TITLE: string | null;
  GATE_NAME: string;
  GATE_SECTOR_ID: string | null;
  GATE_SECTOR_NAME: string | null;
  IS_ONLINE: boolean;
  IS_SYNCING: boolean;
  LAST_SYNCED_AT: string | null;
  SYNC_CURSOR: string | null;
  TOTAL_TICKETS: number;
  PENDING_SYNC_COUNT: number;
  CONFLICTS: readonly IStaffConflictAlert[];
  LAST_SCAN_FEEDBACK: ILocalScanOutput | null;
  SET_EVENT_AND_GATE: (payload: {
    eventId: string;
    eventTitle: string;
    gateName: string;
    gateSectorId: string;
    gateSectorName: string;
  }) => void;
  SET_ONLINE: (isOnline: boolean) => void;
  SET_SYNCING: (isSyncing: boolean) => void;
  SET_BUNDLE_STATS: (payload: {
    totalTickets: number;
    pendingSyncCount: number;
    lastSyncedAt?: string | null;
    syncCursor?: string | null;
  }) => void;
  ADD_CONFLICTS: (conflicts: readonly IStaffConflictAlert[]) => void;
  SET_LAST_SCAN_FEEDBACK: (feedback: ILocalScanOutput | null) => void;
  RESET_STAFF_STATE: () => void;
}
