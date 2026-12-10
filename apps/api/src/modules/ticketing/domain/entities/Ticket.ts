import { randomUUID } from 'node:crypto';
import type { TPricingTier, TTicketStatus } from '@/modules/ticketing/domain/constants.js';
import { TicketCannotBeCancelledError } from '@/modules/ticketing/domain/errors/TicketCannotBeCancelledError.js';
import { TicketCannotBeTransferredError } from '@/modules/ticketing/domain/errors/TicketCannotBeTransferredError.js';
import { Entity } from '@/shared/domain/Entity.js';

export interface ITicketProps {
  orderItemId: string;
  eventId: string;
  sectorId: string;
  seatId: string | null;
  ownerId: string;
  ownerCpfHash: string;
  ownerName: string;
  pricingTier: TPricingTier;
  status: TTicketStatus;
  totpSecretEncrypted: string;
  transferVersion: number;
  checkedInAt: Date | null;
  checkedInGate: string | null;
  createdAt: Date;
}

export interface IIssueTicketProps {
  id?: string;
  orderItemId: string;
  eventId: string;
  sectorId: string;
  seatId: string | null;
  ownerId: string;
  ownerCpfHash: string;
  ownerName: string;
  pricingTier: TPricingTier;
  totpSecretEncrypted: string;
  createdAt: Date;
}

export class Ticket extends Entity<ITicketProps> {
  private constructor(props: ITicketProps, id: string) {
    super(props, id);
  }

  public static issue(input: IIssueTicketProps): Ticket {
    return new Ticket(
      {
        orderItemId: input.orderItemId,
        eventId: input.eventId,
        sectorId: input.sectorId,
        seatId: input.seatId,
        ownerId: input.ownerId,
        ownerCpfHash: input.ownerCpfHash,
        ownerName: input.ownerName,
        pricingTier: input.pricingTier,
        status: 'ACTIVE',
        totpSecretEncrypted: input.totpSecretEncrypted,
        transferVersion: 1,
        checkedInAt: null,
        checkedInGate: null,
        createdAt: input.createdAt,
      },
      input.id ?? randomUUID(),
    );
  }

  public static reconstitute(props: ITicketProps, id: string): Ticket {
    return new Ticket(props, id);
  }

  public get orderItemId(): string {
    return this.props.orderItemId;
  }

  public get eventId(): string {
    return this.props.eventId;
  }

  public get sectorId(): string {
    return this.props.sectorId;
  }

  public get seatId(): string | null {
    return this.props.seatId;
  }

  public get ownerId(): string {
    return this.props.ownerId;
  }

  public get ownerCpfHash(): string {
    return this.props.ownerCpfHash;
  }

  public get ownerName(): string {
    return this.props.ownerName;
  }

  public get pricingTier(): TPricingTier {
    return this.props.pricingTier;
  }

  public get status(): TTicketStatus {
    return this.props.status;
  }

  public get totpSecretEncrypted(): string {
    return this.props.totpSecretEncrypted;
  }

  public get transferVersion(): number {
    return this.props.transferVersion;
  }

  public get checkedInAt(): Date | null {
    return this.props.checkedInAt;
  }

  public get checkedInGate(): string | null {
    return this.props.checkedInGate;
  }

  public get createdAt(): Date {
    return this.props.createdAt;
  }

  public cancel(): void {
    if (this.props.status !== 'ACTIVE') {
      throw new TicketCannotBeCancelledError(this.id, this.props.status);
    }
    this.props.status = 'CANCELLED';
  }

  public transferTo(input: {
    newOwnerId: string;
    newOwnerCpfHash: string;
    newOwnerName: string;
    newTotpSecretEncrypted: string;
  }): void {
    if (this.props.status !== 'ACTIVE') {
      throw new TicketCannotBeTransferredError(this.id, this.props.status);
    }
    this.props.ownerId = input.newOwnerId;
    this.props.ownerCpfHash = input.newOwnerCpfHash;
    this.props.ownerName = input.newOwnerName;
    this.props.totpSecretEncrypted = input.newTotpSecretEncrypted;
    this.props.transferVersion += 1;
  }

  public checkIn(gateName: string, scannedAt: Date): void {
    if (this.props.status !== 'ACTIVE') {
      throw new TicketCannotBeCancelledError(this.id, this.props.status);
    }
    this.props.status = 'CHECKED_IN';
    this.props.checkedInAt = scannedAt;
    this.props.checkedInGate = gateName;
  }

  public flagOfflineConflict(earlierScan?: { gateName: string; scannedAt: Date }): void {
    this.props.status = 'CONFLICT_FLAGGED';
    if (earlierScan) {
      this.props.checkedInAt = earlierScan.scannedAt;
      this.props.checkedInGate = earlierScan.gateName;
    }
  }
}
