import { PricingTier } from '@eventos/graphql';
import { create } from 'zustand';
import type { IReservationStoreState, ISelectedTicketDraft } from './types';

function createClientKey(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}:${crypto.randomUUID()}`;
  }
  return `${prefix}:${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export const useReservationStore = create<IReservationStoreState>((set) => ({
  EVENT_ID: null,
  SELECTED_ITEMS: [],
  ACTIVE_ORDER_ID: null,
  EXPIRES_AT_ISO: null,
  IDEMPOTENCY_KEY: null,

  SET_EVENT: (eventId: string): void => {
    set((state) => {
      if (state.EVENT_ID === eventId) {
        return state;
      }
      return {
        EVENT_ID: eventId,
        SELECTED_ITEMS: [],
        ACTIVE_ORDER_ID: null,
        EXPIRES_AT_ISO: null,
        IDEMPOTENCY_KEY: null,
      };
    });
  },

  TOGGLE_SEAT: (item): void => {
    set((state) => {
      const existing = state.SELECTED_ITEMS.find((entry) => entry.seatId === item.seatId);
      const nextItems: ISelectedTicketDraft[] = existing
        ? state.SELECTED_ITEMS.filter((entry) => entry.seatId !== item.seatId)
        : [
            ...state.SELECTED_ITEMS,
            {
              clientKey: `seat:${item.seatId ?? item.seatCode ?? 'unknown'}`,
              sectorId: item.sectorId,
              sectorName: item.sectorName,
              seatId: item.seatId,
              seatCode: item.seatCode,
              pricingTier: PricingTier.Full,
              unitFullPriceCents: item.unitFullPriceCents,
            },
          ];
      return {
        SELECTED_ITEMS: nextItems,
        IDEMPOTENCY_KEY: createClientKey('idem'),
      };
    });
  },

  ADD_GA_TICKET: (item): void => {
    set((state) => ({
      SELECTED_ITEMS: [
        ...state.SELECTED_ITEMS,
        {
          clientKey: createClientKey(`ga:${item.sectorId}`),
          sectorId: item.sectorId,
          sectorName: item.sectorName,
          seatId: null,
          seatCode: null,
          pricingTier: PricingTier.Full,
          unitFullPriceCents: item.unitFullPriceCents,
        },
      ],
      IDEMPOTENCY_KEY: createClientKey('idem'),
    }));
  },

  REMOVE_ITEM: (clientKey: string): void => {
    set((state) => ({
      SELECTED_ITEMS: state.SELECTED_ITEMS.filter((entry) => entry.clientKey !== clientKey),
      IDEMPOTENCY_KEY: createClientKey('idem'),
    }));
  },

  SET_ITEM_PRICING_TIER: (clientKey: string, pricingTier: PricingTier): void => {
    set((state) => ({
      SELECTED_ITEMS: state.SELECTED_ITEMS.map((entry) =>
        entry.clientKey === clientKey ? { ...entry, pricingTier } : entry,
      ),
      IDEMPOTENCY_KEY: createClientKey('idem'),
    }));
  },

  SET_ACTIVE_RESERVATION: (orderId: string, expiresAtIso: string): void => {
    set({
      ACTIVE_ORDER_ID: orderId,
      EXPIRES_AT_ISO: expiresAtIso,
      SELECTED_ITEMS: [],
      IDEMPOTENCY_KEY: null,
    });
  },

  CLEAR_RESERVATION: (): void => {
    set({
      ACTIVE_ORDER_ID: null,
      EXPIRES_AT_ISO: null,
    });
  },

  CLEAR_SELECTION: (): void => {
    set({
      SELECTED_ITEMS: [],
      IDEMPOTENCY_KEY: null,
    });
  },
}));
