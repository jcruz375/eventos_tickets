import { randomUUID } from 'node:crypto';
import type { TPaymentMethod, TPaymentStatus } from '@/modules/payments/domain/constants.js';
import { PaymentCannotBeRefundedError } from '@/modules/payments/domain/errors/PaymentCannotBeRefundedError.js';
import { Entity } from '@/shared/domain/Entity.js';

export interface IPaymentProps {
  orderId: string;
  method: TPaymentMethod;
  status: TPaymentStatus;
  amountCents: number;
  externalId: string | null;
  failureReason: string | null;
  metadataJson: Record<string, unknown>;
  createdAt: Date;
  updatedAt: Date;
}

export interface ICreatePaymentProps {
  id?: string;
  orderId: string;
  method: TPaymentMethod;
  amountCents: number;
  metadataJson?: Record<string, unknown>;
  now: Date;
}

export class Payment extends Entity<IPaymentProps> {
  private constructor(props: IPaymentProps, id: string) {
    super(props, id);
  }

  public static create(input: ICreatePaymentProps): Payment {
    const id = input.id ?? randomUUID();
    return new Payment(
      {
        orderId: input.orderId,
        method: input.method,
        status: 'PENDING',
        amountCents: input.amountCents,
        externalId: null,
        failureReason: null,
        metadataJson: input.metadataJson ?? {},
        createdAt: input.now,
        updatedAt: input.now,
      },
      id,
    );
  }

  public static reconstitute(props: IPaymentProps, id: string): Payment {
    return new Payment(props, id);
  }

  public get orderId(): string {
    return this.props.orderId;
  }

  public get method(): TPaymentMethod {
    return this.props.method;
  }

  public get status(): TPaymentStatus {
    return this.props.status;
  }

  public get amountCents(): number {
    return this.props.amountCents;
  }

  public get externalId(): string | null {
    return this.props.externalId;
  }

  public get failureReason(): string | null {
    return this.props.failureReason;
  }

  public get metadataJson(): Record<string, unknown> {
    return this.props.metadataJson;
  }

  public get createdAt(): Date {
    return this.props.createdAt;
  }

  public get updatedAt(): Date {
    return this.props.updatedAt;
  }

  public attachExternalCharge(
    externalId: string,
    metadata: Record<string, unknown>,
    now: Date,
  ): void {
    this.props.externalId = externalId;
    this.props.metadataJson = { ...this.props.metadataJson, ...metadata };
    this.props.updatedAt = now;
  }

  public approve(now: Date): void {
    if (this.props.status !== 'PENDING') {
      return;
    }
    this.props.status = 'APPROVED';
    this.props.failureReason = null;
    this.props.updatedAt = now;
  }

  public fail(reason: string, now: Date): void {
    if (this.props.status !== 'PENDING') {
      return;
    }
    this.props.status = 'FAILED';
    this.props.failureReason = reason;
    this.props.updatedAt = now;
    this.addDomainEvent({
      eventType: 'payment.failed',
      aggregateType: 'Payment',
      aggregateId: this.id,
      occurredAt: now,
      payload: {
        paymentId: this.id,
        orderId: this.props.orderId,
        method: this.props.method,
        amountCents: this.props.amountCents,
        reason,
      },
    });
  }

  public refund(now: Date, reason?: string | null): void {
    if (this.props.status !== 'APPROVED') {
      throw new PaymentCannotBeRefundedError(this.id, this.props.status);
    }
    this.props.status = 'REFUNDED';
    this.props.updatedAt = now;
    if (reason) {
      this.props.metadataJson = { ...this.props.metadataJson, refundReason: reason };
    }
  }
}
