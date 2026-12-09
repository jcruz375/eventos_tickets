import { CpfLimitExceededError } from '@/modules/ticketing/domain/errors/CpfLimitExceededError.js';

export interface IEventCpfQuotaProps {
  eventId: string;
  cpfHash: string;
  reservedCount: number;
  ownedCount: number;
}

export class EventCpfQuota {
  public readonly eventId: string;
  public readonly cpfHash: string;
  private _reservedCount: number;
  private _ownedCount: number;

  public constructor(props: IEventCpfQuotaProps) {
    this.eventId = props.eventId;
    this.cpfHash = props.cpfHash;
    this._reservedCount = props.reservedCount;
    this._ownedCount = props.ownedCount;
  }

  public get reservedCount(): number {
    return this._reservedCount;
  }

  public get ownedCount(): number {
    return this._ownedCount;
  }

  public get totalCount(): number {
    return this._reservedCount + this._ownedCount;
  }

  public reserve(quantity: number, maxTicketsPerCpf: number): void {
    if (this.totalCount + quantity > maxTicketsPerCpf) {
      throw new CpfLimitExceededError(maxTicketsPerCpf, this.totalCount);
    }
    this._reservedCount += quantity;
  }

  public releaseReservation(quantity: number): void {
    this._reservedCount = Math.max(0, this._reservedCount - quantity);
  }

  public confirmSale(quantity: number): void {
    this._reservedCount = Math.max(0, this._reservedCount - quantity);
    this._ownedCount += quantity;
  }

  public refundOwned(quantity: number): void {
    this._ownedCount = Math.max(0, this._ownedCount - quantity);
  }
}
