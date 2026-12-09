import { create } from 'zustand';
import type { TSseConnectionStatus } from '@/lib/graphqlSseClient';

export type TQueuePhase = 'NOT_JOINED' | 'WAITING_ROOM' | 'IN_QUEUE' | 'ADMITTED';
export type TStoreConnectionStatus = 'IDLE' | TSseConnectionStatus;

export interface IQueueAnnouncementItem {
  id: string;
  eventId: string;
  authorId: string;
  message: string;
  createdAt: string;
}

export interface IWaitingRoomState {
  EVENT_ID: string | null;
  PHASE: TQueuePhase;
  POSITION: number | null;
  TOTAL_IN_QUEUE: number;
  ETA_SECONDS: number | null;
  QUEUE_PASS_TOKEN: string | null;
  ANNOUNCEMENTS: IQueueAnnouncementItem[];
  CONNECTION_STATUS: TStoreConnectionStatus;
  HYDRATE_EVENT_QUEUE: (eventId: string) => void;
  SET_CONNECTION_STATUS: (status: TStoreConnectionStatus) => void;
  SET_QUEUE_STATUS: (payload: {
    eventId?: string;
    phase: TQueuePhase;
    position: number | null;
    totalInQueue: number;
    etaSeconds: number | null;
    queuePassToken: string | null;
    announcements?: IQueueAnnouncementItem[];
  }) => void;
  RESET_QUEUE: () => void;
}

function getStorageKey(eventId: string): string {
  return `eventos:queue-pass:${eventId}`;
}

function readStoredQueuePass(eventId: string): string | null {
  if (typeof window === 'undefined') {
    return null;
  }
  try {
    return window.sessionStorage.getItem(getStorageKey(eventId));
  } catch {
    return null;
  }
}

function writeStoredQueuePass(eventId: string, token: string): void {
  if (typeof window === 'undefined') {
    return;
  }
  try {
    window.sessionStorage.setItem(getStorageKey(eventId), token);
  } catch {
    // Ignore storage quota/privacy errors
  }
}

export const useWaitingRoomStore = create<IWaitingRoomState>((set, get) => ({
  EVENT_ID: null,
  PHASE: 'NOT_JOINED',
  POSITION: null,
  TOTAL_IN_QUEUE: 0,
  ETA_SECONDS: null,
  QUEUE_PASS_TOKEN: null,
  ANNOUNCEMENTS: [],
  CONNECTION_STATUS: 'IDLE',
  HYDRATE_EVENT_QUEUE: (eventId) => {
    if (get().EVENT_ID === eventId) {
      return;
    }
    const storedToken = readStoredQueuePass(eventId);
    set({
      EVENT_ID: eventId,
      PHASE: storedToken ? 'ADMITTED' : 'NOT_JOINED',
      POSITION: storedToken ? 0 : null,
      TOTAL_IN_QUEUE: 0,
      ETA_SECONDS: storedToken ? 0 : null,
      QUEUE_PASS_TOKEN: storedToken,
      ANNOUNCEMENTS: [],
      CONNECTION_STATUS: 'IDLE',
    });
  },
  SET_CONNECTION_STATUS: (status) => set({ CONNECTION_STATUS: status }),
  SET_QUEUE_STATUS: (payload) =>
    set((state) => {
      const targetEventId = payload.eventId ?? state.EVENT_ID;
      if (targetEventId && payload.queuePassToken) {
        writeStoredQueuePass(targetEventId, payload.queuePassToken);
      }
      const nextAnnouncements =
        payload.announcements && payload.announcements.length > 0
          ? payload.announcements
          : state.ANNOUNCEMENTS;

      return {
        EVENT_ID: targetEventId,
        PHASE: payload.phase,
        POSITION: payload.position,
        TOTAL_IN_QUEUE: payload.totalInQueue,
        ETA_SECONDS: payload.etaSeconds,
        QUEUE_PASS_TOKEN: payload.queuePassToken ?? state.QUEUE_PASS_TOKEN,
        ANNOUNCEMENTS: nextAnnouncements,
      };
    }),
  RESET_QUEUE: () =>
    set({
      EVENT_ID: null,
      PHASE: 'NOT_JOINED',
      POSITION: null,
      TOTAL_IN_QUEUE: 0,
      ETA_SECONDS: null,
      QUEUE_PASS_TOKEN: null,
      ANNOUNCEMENTS: [],
      CONNECTION_STATUS: 'IDLE',
    }),
}));
