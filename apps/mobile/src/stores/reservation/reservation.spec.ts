import { useReservationStore } from './index';

describe('useReservationStore', () => {
  beforeEach(() => {
    useReservationStore.getState().CLEAR_RESERVATION();
  });

  it('selects sector, toggles seats, and sets active order', () => {
    const store = useReservationStore.getState();
    store.SELECT_SECTOR('sec-1');
    store.TOGGLE_SEAT('seat-1');
    store.TOGGLE_SEAT('seat-2');
    store.TOGGLE_SEAT('seat-1');
    store.SET_PRICING_TIER('HALF');
    store.SET_ACTIVE_ORDER('order-1', '2026-12-20T20:10:00.000Z');

    const next = useReservationStore.getState();
    expect(next.SELECTED_SECTOR_ID).toBe('sec-1');
    expect(next.SELECTED_SEAT_IDS).toEqual(['seat-2']);
    expect(next.PRICING_TIER).toBe('HALF');
    expect(next.ACTIVE_ORDER_ID).toBe('order-1');
  });
});
