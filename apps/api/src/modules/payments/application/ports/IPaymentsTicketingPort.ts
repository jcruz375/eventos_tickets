import type { IOrderOutput } from '@/modules/ticketing/application/dtos/types.js';
import type { ITransactionContext } from '@/shared/application/IUnitOfWork.js';

export interface IOrderCheckoutSummary {
  id: string;
  eventId: string;
  buyerId: string;
  status: string;
  totalCents: number;
  expiresAt: Date;
}

export interface IConfirmOrderPaymentResult {
  issuedTicketCount: number;
  seatIds: string[];
  buyerId: string;
}

export interface IOrderRefundValidation {
  orderId: string;
  eventId: string;
  buyerId: string;
  organizerId: string;
  totalCents: number;
}

export interface IExecutePaidOrderRefundResult {
  order: IOrderOutput;
  seatIds: string[];
  buyerId: string;
}

export interface IPaymentsTicketingPort {
  getOrderForCheckout(orderId: string, buyerId: string): Promise<IOrderCheckoutSummary | null>;
  confirmOrderPaymentAndIssueTickets(
    params: { orderId: string; paymentId: string; now: Date },
    tx: ITransactionContext,
  ): Promise<IConfirmOrderPaymentResult>;
  releaseSeatLocks(seatIds: readonly string[], buyerId: string): Promise<void>;
  validateOrderForRefund(params: {
    orderId: string;
    organizerId: string;
  }): Promise<IOrderRefundValidation>;
  executePaidOrderRefund(
    params: { orderId: string; organizerId: string; reason?: string | null; now: Date },
    tx: ITransactionContext,
  ): Promise<IExecutePaidOrderRefundResult>;
}
