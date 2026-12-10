import { randomUUID } from 'node:crypto';
import type { TCheckinResult } from '@/modules/checkin/domain/constants.js';
import { Entity } from '@/shared/domain/Entity.js';

export interface ICheckinLogProps {
  eventId: string;
  ticketId: string | null;
  staffUserId: string;
  gateName: string;
  result: TCheckinResult;
  wasOffline: boolean;
  clientScanId: string;
  scannedAt: Date;
  syncedAt: Date;
}

export interface ICreateCheckinLogProps {
  id?: string;
  eventId: string;
  ticketId: string | null;
  staffUserId: string;
  gateName: string;
  result: TCheckinResult;
  wasOffline: boolean;
  clientScanId?: string;
  scannedAt: Date;
  syncedAt?: Date;
}

export class CheckinLog extends Entity<ICheckinLogProps> {
  private constructor(props: ICheckinLogProps, id: string) {
    super(props, id);
  }

  public static create(input: ICreateCheckinLogProps): CheckinLog {
    return new CheckinLog(
      {
        eventId: input.eventId,
        ticketId: input.ticketId,
        staffUserId: input.staffUserId,
        gateName: input.gateName,
        result: input.result,
        wasOffline: input.wasOffline,
        clientScanId: input.clientScanId ?? randomUUID(),
        scannedAt: input.scannedAt,
        syncedAt: input.syncedAt ?? new Date(),
      },
      input.id ?? randomUUID(),
    );
  }

  public static reconstitute(props: ICheckinLogProps, id: string): CheckinLog {
    return new CheckinLog(props, id);
  }

  public get eventId(): string {
    return this.props.eventId;
  }

  public get ticketId(): string | null {
    return this.props.ticketId;
  }

  public get staffUserId(): string {
    return this.props.staffUserId;
  }

  public get gateName(): string {
    return this.props.gateName;
  }

  public get result(): TCheckinResult {
    return this.props.result;
  }

  public get wasOffline(): boolean {
    return this.props.wasOffline;
  }

  public get clientScanId(): string {
    return this.props.clientScanId;
  }

  public get scannedAt(): Date {
    return this.props.scannedAt;
  }

  public get syncedAt(): Date {
    return this.props.syncedAt;
  }
}
