import type { TPaymentMethod, TPaymentStatus } from '@/modules/payments/domain/constants.js';
import type { Payment } from '@/modules/payments/domain/entities/Payment.js';

export interface IStartCheckoutInput {
  orderId: string;
  buyerId: string;
  method: TPaymentMethod;
  cardHolderName?: string | null;
  cardLast4?: string | null;
  cardBrand?: string | null;
  simulateFailure?: boolean;
}

export interface IGetOrderPaymentInput {
  orderId: string;
  requesterId: string;
}

export interface IProcessPaymentWebhookInput {
  externalId: string;
  status: 'APPROVED' | 'FAILED';
  failureReason?: string | null;
  occurredAt?: Date;
}

export interface IProcessPaymentWebhookOutput {
  paymentId: string;
  orderId: string;
  status: TPaymentStatus;
  idempotentReplay: boolean;
  issuedTicketCount: number;
}

export interface ICancelAndRefundOrderInput {
  orderId: string;
  organizerId: string;
  reason?: string | null;
}

export interface IPaymentOutput {
  id: string;
  orderId: string;
  method: TPaymentMethod;
  status: TPaymentStatus;
  amountCents: number;
  externalId: string | null;
  failureReason: string | null;
  pixCopyPaste: string | null;
  pixQrPayload: string | null;
  cardLast4: string | null;
  cardBrand: string | null;
  createdAt: Date;
  updatedAt: Date;
}

function readOptionalString(record: Record<string, unknown>, key: string): string | null {
  const value = record[key];
  return typeof value === 'string' && value.length > 0 ? value : null;
}

export function toPaymentOutput(payment: Payment): IPaymentOutput {
  return {
    id: payment.id,
    orderId: payment.orderId,
    method: payment.method,
    status: payment.status,
    amountCents: payment.amountCents,
    externalId: payment.externalId,
    failureReason: payment.failureReason,
    pixCopyPaste: readOptionalString(payment.metadataJson, 'pixCopyPaste'),
    pixQrPayload: readOptionalString(payment.metadataJson, 'pixQrPayload'),
    cardLast4: readOptionalString(payment.metadataJson, 'cardLast4'),
    cardBrand: readOptionalString(payment.metadataJson, 'cardBrand'),
    createdAt: payment.createdAt,
    updatedAt: payment.updatedAt,
  };
}
