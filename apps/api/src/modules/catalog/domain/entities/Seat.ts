import { randomUUID } from 'node:crypto';
import type { TSeatStatus } from '@/modules/catalog/domain/constants.js';
import { Entity } from '@/shared/domain/Entity.js';

export interface ISeatProps {
  sectorId: string;
  rowLabel: string;
  colNumber: number;
  code: string;
  status: TSeatStatus;
  isBlocked: boolean;
}

export interface ICreateSeatProps {
  sectorId: string;
  rowLabel: string;
  colNumber: number;
  isBlocked: boolean;
}

export class Seat extends Entity<ISeatProps> {
  private constructor(props: ISeatProps, id: string) {
    super(props, id);
  }

  public static create(input: ICreateSeatProps, id: string = randomUUID()): Seat {
    const rowLabel = input.rowLabel.trim().toUpperCase();
    const code = `${rowLabel}${input.colNumber}`;
    return new Seat(
      {
        sectorId: input.sectorId,
        rowLabel,
        colNumber: input.colNumber,
        code,
        status: input.isBlocked ? 'BLOCKED' : 'AVAILABLE',
        isBlocked: input.isBlocked,
      },
      id,
    );
  }

  public static reconstitute(props: ISeatProps, id: string): Seat {
    return new Seat(props, id);
  }

  public get sectorId(): string {
    return this.props.sectorId;
  }

  public get rowLabel(): string {
    return this.props.rowLabel;
  }

  public get colNumber(): number {
    return this.props.colNumber;
  }

  public get code(): string {
    return this.props.code;
  }

  public get status(): TSeatStatus {
    return this.props.status;
  }

  public get isBlocked(): boolean {
    return this.props.isBlocked;
  }

  public isAvailable(): boolean {
    return !this.props.isBlocked && this.props.status === 'AVAILABLE';
  }

  public reserve(): void {
    this.props.status = 'RESERVED';
  }

  public markSold(): void {
    this.props.status = 'SOLD';
  }

  public releaseReservation(): void {
    if (!this.props.isBlocked) {
      this.props.status = 'AVAILABLE';
    }
  }
}
