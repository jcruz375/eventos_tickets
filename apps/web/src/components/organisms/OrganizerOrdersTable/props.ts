import type { OrderStatus, PaymentMethod, PaymentStatus } from '@eventos/graphql';

export interface IOrganizerOrderRow {
  id: string;
  buyerName: string;
  buyerCpfMasked: string;
  status: OrderStatus;
  totalCents: number;
  itemCount: number;
  paymentMethod: PaymentMethod | null;
  paymentStatus: PaymentStatus | null;
  createdAt: string;
}

export interface IOrganizerOrdersTableProps {
  orders: readonly IOrganizerOrderRow[];
  refundingOrderId?: string | null;
  onRequestRefund: (orderId: string) => void;
}
