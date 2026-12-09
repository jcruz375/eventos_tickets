import type { TQueuePhase } from '@/modules/waiting-room/domain/constants.js';
import type { QueueAnnouncement } from '@/modules/waiting-room/domain/entities/QueueAnnouncement.js';

export interface IQueueAnnouncementOutput {
  id: string;
  eventId: string;
  authorId: string;
  message: string;
  createdAt: string;
}

export interface IQueueStatusOutput {
  eventId: string;
  userId: string;
  phase: TQueuePhase;
  position: number | null;
  totalInQueue: number;
  etaSeconds: number | null;
  queuePassToken: string | null;
  announcements: IQueueAnnouncementOutput[];
}

export interface IJoinWaitingRoomInput {
  eventId: string;
  userId: string;
}

export interface IGetQueueStatusInput {
  eventId: string;
  userId: string;
}

export interface IValidateQueuePassInput {
  eventId: string;
  userId: string;
  queuePassToken: string | null;
}

export interface IPublishQueueAnnouncementInput {
  eventId: string;
  authorId: string;
  message: string;
}

export interface IListQueueAnnouncementsInput {
  eventId: string;
  limit?: number;
}

export function toQueueAnnouncementOutput(entity: QueueAnnouncement): IQueueAnnouncementOutput {
  return {
    id: entity.id,
    eventId: entity.eventId,
    authorId: entity.authorId,
    message: entity.message,
    createdAt: entity.createdAt.toISOString(),
  };
}
