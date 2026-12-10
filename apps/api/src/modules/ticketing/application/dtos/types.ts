import type {
  TFraudStatus,
  TOrderItemStatus,
  TOrderStatus,
  TPricingTier,
  TTicketStatus,
} from '@/modules/ticketing/domain/constants.js';
import type { Order } from '@/modules/ticketing/domain/entities/Order.js';
import type { OrderItem } from '@/modules/ticketing/domain/entities/OrderItem.js';
import type { Ticket } from '@/modules/ticketing/domain/entities/Ticket.js';

export interface IReserveTicketItemInput {
  sectorId: string;
  seatId?: string | null;
  pricingTier: TPricingTier;
}

export interface IReserveSeatsInput {
  eventId: string;
  buyerId: string;
  idempotencyKey?: string | null;
  queuePassToken?: string | null;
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

export interface ITicketOutput {
  id: string;
  orderItemId: string;
  eventId: string;
  sectorId: string;
  seatId: string | null;
  ownerId: string;
  ownerName: string;
  pricingTier: TPricingTier;
  status: TTicketStatus;
  transferVersion: number;
  totpSecret: string | null;
  checkedInAt: Date | null;
  checkedInGate: string | null;
  createdAt: Date;
}

export function toTicketOutput(ticket: Ticket, totpSecret: string | null = null): ITicketOutput {
  return {
    id: ticket.id,
    orderItemId: ticket.orderItemId,
    eventId: ticket.eventId,
    sectorId: ticket.sectorId,
    seatId: ticket.seatId,
    ownerId: ticket.ownerId,
    ownerName: ticket.ownerName,
    pricingTier: ticket.pricingTier,
    status: ticket.status,
    transferVersion: ticket.transferVersion,
    totpSecret,
    checkedInAt: ticket.checkedInAt,
    checkedInGate: ticket.checkedInGate,
    createdAt: ticket.createdAt,
  };
}
