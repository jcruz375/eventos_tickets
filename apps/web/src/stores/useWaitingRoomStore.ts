import { create } from 'zustand';

export type TQueuePhase = 'NOT_JOINED' | 'WAITING_ROOM' | 'IN_QUEUE' | 'ADMITTED';

export interface IQueueAnnouncementItem {
  id: string;
  eventId: string;
  authorId: string;
  message: string;
  createdAt: string;
}

export interface IWaitingRoomState {
  PHASE: TQueuePhase;
  POSITION: number | null;
  TOTAL_IN_QUEUE: number;
  ETA_SECONDS: number | null;
  QUEUE_PASS_TOKEN: string | null;
  ANNOUNCEMENTS: IQueueAnnouncementItem[];
  SET_QUEUE_STATUS: (payload: {
    phase: TQueuePhase;
    position: number | null;
    totalInQueue: number;
    etaSeconds: number | null;
    queuePassToken: string | null;
    announcements?: IQueueAnnouncementItem[];
  }) => void;
  RESET_QUEUE: () => void;
}

export const useWaitingRoomStore = create<IWaitingRoomState>((set) => ({
  PHASE: 'NOT_JOINED',
  POSITION: null,
  TOTAL_IN_QUEUE: 0,
  ETA_SECONDS: null,
  QUEUE_PASS_TOKEN: null,
  ANNOUNCEMENTS: [],
  SET_QUEUE_STATUS: (payload) =>
    set((state) => ({
      PHASE: payload.phase,
      POSITION: payload.position,
      TOTAL_IN_QUEUE: payload.totalInQueue,
      ETA_SECONDS: payload.etaSeconds,
      QUEUE_PASS_TOKEN: payload.queuePassToken,
      ANNOUNCEMENTS: payload.announcements ?? state.ANNOUNCEMENTS,
    })),
  RESET_QUEUE: () =>
    set({
      PHASE: 'NOT_JOINED',
      POSITION: null,
      TOTAL_IN_QUEUE: 0,
      ETA_SECONDS: null,
      QUEUE_PASS_TOKEN: null,
      ANNOUNCEMENTS: [],
    }),
}));
