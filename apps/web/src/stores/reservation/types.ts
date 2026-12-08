import type { PricingTier } from '@eventos/graphql';

export interface ISelectedTicketDraft {
  clientKey: string;
  sectorId: string;
  sectorName: string;
  seatId: string | null;
  seatCode: string | null;
  pricingTier: PricingTier;
  unitFullPriceCents: number;
}

export interface IReservationStoreState {
  EVENT_ID: string | null;
  SELECTED_ITEMS: ISelectedTicketDraft[];
  ACTIVE_ORDER_ID: string | null;
  EXPIRES_AT_ISO: string | null;
  IDEMPOTENCY_KEY: string | null;
  SET_EVENT: (eventId: string) => void;
  TOGGLE_SEAT: (item: Omit<ISelectedTicketDraft, 'clientKey' | 'pricingTier'>) => void;
  ADD_GA_TICKET: (
    item: Omit<ISelectedTicketDraft, 'clientKey' | 'seatId' | 'seatCode' | 'pricingTier'>,
  ) => void;
  REMOVE_ITEM: (clientKey: string) => void;
  SET_ITEM_PRICING_TIER: (clientKey: string, pricingTier: PricingTier) => void;
  SET_ACTIVE_RESERVATION: (orderId: string, expiresAtIso: string) => void;
  CLEAR_RESERVATION: () => void;
  CLEAR_SELECTION: () => void;
}
