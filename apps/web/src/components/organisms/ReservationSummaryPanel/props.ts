import type { PricingTier } from '@eventos/graphql';
import type { ISelectedTicketDraft } from '@/stores/reservation/types';

export interface IActiveReservationItemView {
  id: string;
  sectorName: string;
  seatCode: string | null;
  pricingTier: PricingTier;
  unitPriceCents: number;
}

export interface IActiveReservationView {
  id: string;
  expiresAt: string;
  totalCents: number;
  items: readonly IActiveReservationItemView[];
}

export interface IReservationSummaryPanelProps {
  selectedItems: readonly ISelectedTicketDraft[];
  activeReservation: IActiveReservationView | null;
  maxTicketsPerCpf: number;
  isAuthenticated: boolean;
  isReserving?: boolean;
  isCancelling?: boolean;
  errorMessage?: string | null;
  onChangePricingTier: (clientKey: string, tier: PricingTier) => void;
  onRemoveItem: (clientKey: string) => void;
  onClearSelection: () => void;
  onReserve: () => void;
  onCancelReservation: (orderId: string) => void;
  onProceedToCheckout?: (orderId: string) => void;
  onReservationExpire: () => void;
  onLoginRedirect?: () => void;
}
