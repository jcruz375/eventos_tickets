import { randomUUID } from 'node:crypto';
import { Entity } from '@/shared/domain/Entity.js';

export interface IQueueAnnouncementProps {
  eventId: string;
  authorId: string;
  message: string;
  createdAt: Date;
}

export class QueueAnnouncement extends Entity<IQueueAnnouncementProps> {
  private constructor(props: IQueueAnnouncementProps, id: string) {
    super(props, id);
  }

  public static create(props: {
    id?: string;
    eventId: string;
    authorId: string;
    message: string;
    createdAt?: Date;
  }): QueueAnnouncement {
    const trimmed = props.message.trim();
    if (trimmed.length === 0) {
      throw new Error('Announcement message cannot be empty.');
    }

    return new QueueAnnouncement(
      {
        eventId: props.eventId,
        authorId: props.authorId,
        message: trimmed,
        createdAt: props.createdAt ?? new Date(),
      },
      props.id ?? randomUUID(),
    );
  }

  public static reconstitute(props: IQueueAnnouncementProps, id: string): QueueAnnouncement {
    return new QueueAnnouncement(props, id);
  }

  public get eventId(): string {
    return this.props.eventId;
  }

  public get authorId(): string {
    return this.props.authorId;
  }

  public get message(): string {
    return this.props.message;
  }

  public get createdAt(): Date {
    return this.props.createdAt;
  }
}
