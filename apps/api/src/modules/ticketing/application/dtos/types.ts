import type {
  TFraudStatus,
  TOrderItemStatus,
  TOrderStatus,
  TPricingTier,
} from '@/modules/ticketing/domain/constants.js';
import type { Order } from '@/modules/ticketing/domain/entities/Order.js';
import type { OrderItem } from '@/modules/ticketing/domain/entities/OrderItem.js';

export interface IReserveTicketItemInput {
  sectorId: string;
  seatId?: string | null;
  pricingTier: TPricingTier;
}

export interface IReserveSeatsInput {
  eventId: string;
  buyerId: string;
  idempotencyKey?: string | null;
  items: readonly IReserveTicketItemInput[];
}

export interface IReleaseExpiredReservationInput {
  orderId: string;
  force?: boolean;
}

export interface IReleaseExpiredReservationOutput {
  released: boolean;
  status: string;
}

export interface ICancelReservationInput {
  orderId: string;
  buyerId: string;
}

export interface IOrderItemOutput {
  id: string;
  orderId: string;
  sectorId: string;
  batchId: string;
  seatId: string | null;
  pricingTier: TPricingTier;
  unitPriceCents: number;
  status: TOrderItemStatus;
}

export interface IOrderOutput {
  id: string;
  eventId: string;
  buyerId: string;
  status: TOrderStatus;
  fraudStatus: TFraudStatus;
  totalCents: number;
  expiresAt: Date;
  remainingSeconds: number;
  paidAt: Date | null;
  cancelledAt: Date | null;
  createdAt: Date;
  items: IOrderItemOutput[];
}

export function toOrderItemOutput(item: OrderItem): IOrderItemOutput {
  return {
    id: item.id,
    orderId: item.orderId,
    sectorId: item.sectorId,
    batchId: item.batchId,
    seatId: item.seatId,
    pricingTier: item.pricingTier,
    unitPriceCents: item.unitPriceCents,
    status: item.status,
  };
}

export function toOrderOutput(order: Order, now: Date): IOrderOutput {
  const remainingMs = Math.max(0, order.expiresAt.getTime() - now.getTime());
  const remainingSeconds = order.status === 'RESERVED' ? Math.ceil(remainingMs / 1000) : 0;

  return {
    id: order.id,
    eventId: order.eventId,
    buyerId: order.buyerId,
    status: order.status,
    fraudStatus: order.fraudStatus,
    totalCents: order.totalCents,
    expiresAt: order.expiresAt,
    remainingSeconds,
    paidAt: order.paidAt,
    cancelledAt: order.cancelledAt,
    createdAt: order.createdAt,
    items: order.items.map(toOrderItemOutput),
  };
}
