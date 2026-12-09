import type { IQueueAnnouncementItem, TQueuePhase } from '@/stores/useWaitingRoomStore';

export interface IWaitingRoomPanelProps {
  eventTitle: string;
  phase: TQueuePhase;
  position: number | null;
  totalInQueue: number;
  etaSeconds: number | null;
  announcements: IQueueAnnouncementItem[];
  onJoinQueue: () => void;
  isJoining?: boolean;
}
