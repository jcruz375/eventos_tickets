import { create } from 'zustand';
import type { IReservationStoreState } from './types';

export const useReservationStore = create<IReservationStoreState>((set) => ({
  ACTIVE_ORDER_ID: null,
  SELECTED_SECTOR_ID: null,
  SELECTED_SEAT_IDS: [],
  PRICING_TIER: 'FULL',
  EXPIRES_AT: null,

  SELECT_SECTOR: (sectorId: string): void =>
    set({
      SELECTED_SECTOR_ID: sectorId,
      SELECTED_SEAT_IDS: [],
    }),

  TOGGLE_SEAT: (seatId: string): void =>
    set((state) => {
      const exists = state.SELECTED_SEAT_IDS.includes(seatId);
      return {
        SELECTED_SEAT_IDS: exists
          ? state.SELECTED_SEAT_IDS.filter((id) => id !== seatId)
          : [...state.SELECTED_SEAT_IDS, seatId],
      };
    }),

  SET_PRICING_TIER: (tier: 'FULL' | 'HALF'): void =>
    set({
      PRICING_TIER: tier,
    }),

  SET_ACTIVE_ORDER: (orderId: string, expiresAt: string): void =>
    set({
      ACTIVE_ORDER_ID: orderId,
      EXPIRES_AT: expiresAt,
    }),

  CLEAR_RESERVATION: (): void =>
    set({
      ACTIVE_ORDER_ID: null,
      SELECTED_SECTOR_ID: null,
      SELECTED_SEAT_IDS: [],
      EXPIRES_AT: null,
    }),
}));
