export interface IReservationStoreState {
  ACTIVE_ORDER_ID: string | null;
  SELECTED_SECTOR_ID: string | null;
  SELECTED_SEAT_IDS: string[];
  PRICING_TIER: 'FULL' | 'HALF';
  EXPIRES_AT: string | null;
  SELECT_SECTOR: (sectorId: string) => void;
  TOGGLE_SEAT: (seatId: string) => void;
  SET_PRICING_TIER: (tier: 'FULL' | 'HALF') => void;
  SET_ACTIVE_ORDER: (orderId: string, expiresAt: string) => void;
  CLEAR_RESERVATION: () => void;
}
