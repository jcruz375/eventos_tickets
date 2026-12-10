import { create } from 'zustand';
import type { IStaffCheckinState } from '@/stores/staffCheckin/types';

export const useStaffCheckinStore = create<IStaffCheckinState>((set) => ({
  SELECTED_EVENT_ID: null,
  SELECTED_EVENT_TITLE: null,
  GATE_NAME: 'Portão A',
  GATE_SECTOR_ID: null,
  GATE_SECTOR_NAME: null,
  IS_ONLINE: true,
  IS_SYNCING: false,
  LAST_SYNCED_AT: null,
  SYNC_CURSOR: null,
  TOTAL_TICKETS: 0,
  PENDING_SYNC_COUNT: 0,
  CONFLICTS: [],
  LAST_SCAN_FEEDBACK: null,
  SET_EVENT_AND_GATE: (payload) =>
    set({
      SELECTED_EVENT_ID: payload.eventId,
      SELECTED_EVENT_TITLE: payload.eventTitle,
      GATE_NAME: payload.gateName,
      GATE_SECTOR_ID: payload.gateSectorId,
      GATE_SECTOR_NAME: payload.gateSectorName,
    }),
  SET_ONLINE: (isOnline) => set({ IS_ONLINE: isOnline }),
  SET_SYNCING: (isSyncing) => set({ IS_SYNCING: isSyncing }),
  SET_BUNDLE_STATS: (payload) =>
    set((state) => ({
      TOTAL_TICKETS: payload.totalTickets,
      PENDING_SYNC_COUNT: payload.pendingSyncCount,
      LAST_SYNCED_AT:
        payload.lastSyncedAt !== undefined ? payload.lastSyncedAt : state.LAST_SYNCED_AT,
      SYNC_CURSOR: payload.syncCursor !== undefined ? payload.syncCursor : state.SYNC_CURSOR,
    })),
  ADD_CONFLICTS: (conflicts) =>
    set((state) => {
      if (conflicts.length === 0) {
        return state;
      }
      const existingIds = new Set(state.CONFLICTS.map((c) => c.id));
      const fresh = conflicts.filter((c) => !existingIds.has(c.id));
      return { CONFLICTS: [...fresh, ...state.CONFLICTS] };
    }),
  SET_LAST_SCAN_FEEDBACK: (feedback) => set({ LAST_SCAN_FEEDBACK: feedback }),
  RESET_STAFF_STATE: () =>
    set({
      SELECTED_EVENT_ID: null,
      SELECTED_EVENT_TITLE: null,
      GATE_NAME: 'Portão A',
      GATE_SECTOR_ID: null,
      GATE_SECTOR_NAME: null,
      IS_SYNCING: false,
      LAST_SYNCED_AT: null,
      SYNC_CURSOR: null,
      TOTAL_TICKETS: 0,
      PENDING_SYNC_COUNT: 0,
      CONFLICTS: [],
      LAST_SCAN_FEEDBACK: null,
    }),
}));
