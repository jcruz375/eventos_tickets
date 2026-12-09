import { randomUUID } from 'node:crypto';
import type { TOrderItemStatus, TPricingTier } from '@/modules/ticketing/domain/constants.js';
import { Entity } from '@/shared/domain/Entity.js';

export interface IOrderItemProps {
  orderId: string;
  sectorId: string;
  batchId: string;
  seatId: string | null;
  pricingTier: TPricingTier;
  unitPriceCents: number;
  status: TOrderItemStatus;
}

export interface ICreateOrderItemProps {
  orderId: string;
  sectorId: string;
  batchId: string;
  seatId: string | null;
  pricingTier: TPricingTier;
  unitPriceCents: number;
}

export function computeUnitPriceCents(batchPriceCents: number, pricingTier: TPricingTier): number {
  if (pricingTier === 'HALF') {
    return Math.floor(batchPriceCents / 2);
  }
  return batchPriceCents;
}

export class OrderItem extends Entity<IOrderItemProps> {
  private constructor(props: IOrderItemProps, id: string) {
    super(props, id);
  }

  public static create(input: ICreateOrderItemProps, id: string = randomUUID()): OrderItem {
    return new OrderItem(
      {
        orderId: input.orderId,
        sectorId: input.sectorId,
        batchId: input.batchId,
        seatId: input.seatId,
        pricingTier: input.pricingTier,
        unitPriceCents: input.unitPriceCents,
        status: 'RESERVED',
      },
      id,
    );
  }

  public static reconstitute(props: IOrderItemProps, id: string): OrderItem {
    return new OrderItem(props, id);
  }

  public get orderId(): string {
    return this.props.orderId;
  }

  public get sectorId(): string {
    return this.props.sectorId;
  }

  public get batchId(): string {
    return this.props.batchId;
  }

  public get seatId(): string | null {
    return this.props.seatId;
  }

  public get pricingTier(): TPricingTier {
    return this.props.pricingTier;
  }

  public get unitPriceCents(): number {
    return this.props.unitPriceCents;
  }

  public get status(): TOrderItemStatus {
    return this.props.status;
  }

  public expire(): void {
    this.props.status = 'EXPIRED';
  }

  public markSold(): void {
    this.props.status = 'SOLD';
  }

  public cancel(): void {
    this.props.status = 'CANCELLED';
  }
}
