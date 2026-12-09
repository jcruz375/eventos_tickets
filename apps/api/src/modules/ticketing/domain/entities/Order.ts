import { randomUUID } from 'node:crypto';
import type { TFraudStatus, TOrderStatus } from '@/modules/ticketing/domain/constants.js';
import type { OrderItem } from '@/modules/ticketing/domain/entities/OrderItem.js';
import { OrderCannotBeCancelledError } from '@/modules/ticketing/domain/errors/OrderCannotBeCancelledError.js';
import { Entity } from '@/shared/domain/Entity.js';

export interface IOrderProps {
  eventId: string;
  buyerId: string;
  buyerCpfHash: string;
  status: TOrderStatus;
  fraudStatus: TFraudStatus;
  totalCents: number;
  idempotencyKey: string | null;
  expiresAt: Date;
  paidAt: Date | null;
  cancelledAt: Date | null;
  createdAt: Date;
  items: OrderItem[];
}

export interface ICreateOrderProps {
  id?: string;
  eventId: string;
  buyerId: string;
  buyerCpfHash: string;
  idempotencyKey?: string | null;
  expiresAt: Date;
  createdAt: Date;
  items: OrderItem[];
  reservationTtlSeconds: number;
}

export class Order extends Entity<IOrderProps> {
  private constructor(props: IOrderProps, id: string) {
    super(props, id);
  }

  public static create(input: ICreateOrderProps): Order {
    const orderId = input.id ?? randomUUID();
    const totalCents = input.items.reduce((sum, item) => sum + item.unitPriceCents, 0);

    const order = new Order(
      {
        eventId: input.eventId,
        buyerId: input.buyerId,
        buyerCpfHash: input.buyerCpfHash,
        status: 'RESERVED',
        fraudStatus: 'CLEAR',
        totalCents,
        idempotencyKey: input.idempotencyKey ?? null,
        expiresAt: input.expiresAt,
        paidAt: null,
        cancelledAt: null,
        createdAt: input.createdAt,
        items: [...input.items],
      },
      orderId,
    );

    order.addDomainEvent({
      eventType: 'reservation.created',
      aggregateType: 'Order',
      aggregateId: order.id,
      occurredAt: input.createdAt,
      payload: {
        orderId: order.id,
        eventId: order.eventId,
        buyerId: order.buyerId,
        totalCents: order.totalCents,
        itemCount: order.items.length,
        expiresAt: order.expiresAt.toISOString(),
        reservationTtlSeconds: input.reservationTtlSeconds,
      },
    });

    return order;
  }

  public static reconstitute(props: IOrderProps, id: string): Order {
    return new Order(props, id);
  }

  public get eventId(): string {
    return this.props.eventId;
  }

  public get buyerId(): string {
    return this.props.buyerId;
  }

  public get buyerCpfHash(): string {
    return this.props.buyerCpfHash;
  }

  public get status(): TOrderStatus {
    return this.props.status;
  }

  public get fraudStatus(): TFraudStatus {
    return this.props.fraudStatus;
  }

  public get totalCents(): number {
    return this.props.totalCents;
  }

  public get idempotencyKey(): string | null {
    return this.props.idempotencyKey;
  }

  public get expiresAt(): Date {
    return this.props.expiresAt;
  }

  public get paidAt(): Date | null {
    return this.props.paidAt;
  }

  public get cancelledAt(): Date | null {
    return this.props.cancelledAt;
  }

  public get createdAt(): Date {
    return this.props.createdAt;
  }

  public get items(): readonly OrderItem[] {
    return this.props.items;
  }

  public expire(now: Date): void {
    if (this.props.status !== 'RESERVED') {
      return;
    }
    this.props.status = 'EXPIRED';
    for (const item of this.props.items) {
      item.expire();
    }
    this.addDomainEvent({
      eventType: 'reservation.expired',
      aggregateType: 'Order',
      aggregateId: this.id,
      occurredAt: now,
      payload: {
        orderId: this.id,
        eventId: this.props.eventId,
        buyerId: this.props.buyerId,
      },
    });
  }

  public cancel(now: Date): void {
    if (this.props.status !== 'RESERVED') {
      throw new OrderCannotBeCancelledError(this.id, this.props.status);
    }
    this.props.status = 'CANCELLED';
    this.props.cancelledAt = now;
    for (const item of this.props.items) {
      item.cancel();
    }
    this.addDomainEvent({
      eventType: 'reservation.cancelled',
      aggregateType: 'Order',
      aggregateId: this.id,
      occurredAt: now,
      payload: {
        orderId: this.id,
        eventId: this.props.eventId,
        buyerId: this.props.buyerId,
      },
    });
  }

  public markPaid(now: Date): void {
    if (this.props.status !== 'RESERVED') {
      throw new OrderCannotBeCancelledError(this.id, this.props.status);
    }
    this.props.status = 'PAID';
    this.props.paidAt = now;
    for (const item of this.props.items) {
      item.markSold();
    }
  }

  public refund(now: Date, reason?: string | null): void {
    if (this.props.status !== 'PAID') {
      throw new OrderCannotBeCancelledError(this.id, this.props.status);
    }
    this.props.status = 'REFUNDED';
    this.props.cancelledAt = now;
    for (const item of this.props.items) {
      item.cancel();
    }
    this.addDomainEvent({
      eventType: 'order.refunded',
      aggregateType: 'Order',
      aggregateId: this.id,
      occurredAt: now,
      payload: {
        orderId: this.id,
        eventId: this.props.eventId,
        buyerId: this.props.buyerId,
        totalCents: this.props.totalCents,
        reason: reason ?? null,
      },
    });
  }
}
