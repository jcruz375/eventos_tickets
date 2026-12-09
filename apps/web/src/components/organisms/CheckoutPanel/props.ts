import type { PaymentMethod, PaymentStatus } from '@eventos/graphql';

export interface ICheckoutOrderSummary {
  id: string;
  totalCents: number;
  expiresAt: string;
  itemCount: number;
}

export interface ICheckoutPaymentView {
  id: string;
  method: PaymentMethod;
  status: PaymentStatus;
  amountCents: number;
  pixCopyPaste: string | null;
  pixQrPayload: string | null;
  cardLast4: string | null;
  cardBrand: string | null;
  failureReason: string | null;
}

export interface ICheckoutSubmitPayload {
  method: PaymentMethod;
  cardHolderName?: string;
  cardLast4?: string;
  cardBrand?: string;
}

export interface ICheckoutPanelProps {
  order: ICheckoutOrderSummary;
  payment: ICheckoutPaymentView | null;
  isSubmitting?: boolean;
  errorMessage?: string | null;
  onSubmitPayment: (payload: ICheckoutSubmitPayload) => void;
  onReservationExpire: () => void;
  onGoToWallet?: () => void;
}
