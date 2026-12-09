import type {
  IQueueAnnouncementItem,
  TQueuePhase,
  TStoreConnectionStatus,
} from '@/stores/useWaitingRoomStore';

export interface IWaitingRoomPanelProps {
  eventTitle: string;
  venueName?: string;
  salesOpenAtLabel?: string;
  phase: TQueuePhase;
  position: number | null;
  totalInQueue: number;
  etaSeconds: number | null;
  announcements: IQueueAnnouncementItem[];
  connectionStatus?: TStoreConnectionStatus;
  isAuthenticated?: boolean;
  onJoinQueue: () => void;
  isJoining?: boolean;
}
