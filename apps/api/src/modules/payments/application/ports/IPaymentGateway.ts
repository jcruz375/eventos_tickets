import type { TPaymentMethod } from '@/modules/payments/domain/constants.js';

export interface ICreateChargeInput {
  paymentId: string;
  orderId: string;
  method: TPaymentMethod;
  amountCents: number;
  cardLast4?: string | null;
  cardBrand?: string | null;
  simulateFailure?: boolean;
}

export interface ICreateChargeResult {
  externalId: string;
  pixCopyPaste: string | null;
  pixQrPayload: string | null;
  cardLast4: string | null;
  cardBrand: string | null;
}

export interface IRefundChargeInput {
  externalId: string;
  amountCents: number;
  reason?: string | null;
}

export interface IRefundChargeResult {
  refundId: string;
  status: 'REFUNDED';
}

export interface IPaymentGateway {
  createCharge(input: ICreateChargeInput): Promise<ICreateChargeResult>;
  refundCharge(input: IRefundChargeInput): Promise<IRefundChargeResult>;
}
