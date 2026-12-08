import { PricingTier } from '@eventos/graphql';
import { beforeEach, describe, expect, it } from 'vitest';
import { useReservationStore } from './index';

describe('useReservationStore', () => {
  beforeEach(() => {
    useReservationStore.setState({
      EVENT_ID: null,
      SELECTED_ITEMS: [],
      ACTIVE_ORDER_ID: null,
      EXPIRES_AT_ISO: null,
      IDEMPOTENCY_KEY: null,
    });
  });

  it('toggles seats, adds GA tickets, updates pricing tier, and resets on event change', () => {
    const store = useReservationStore.getState();
    store.SET_EVENT('event-1');

    store.TOGGLE_SEAT({
      sectorId: 'sector-1',
      sectorName: 'Cadeira A',
      seatId: 'seat-1',
      seatCode: 'A1',
      unitFullPriceCents: 10000,
    });
    expect(useReservationStore.getState().SELECTED_ITEMS).toHaveLength(1);
    expect(useReservationStore.getState().IDEMPOTENCY_KEY).toBeTruthy();

    store.SET_ITEM_PRICING_TIER('seat:seat-1', PricingTier.Half);
    expect(useReservationStore.getState().SELECTED_ITEMS[0]?.pricingTier).toBe(PricingTier.Half);

    store.ADD_GA_TICKET({
      sectorId: 'sector-2',
      sectorName: 'Pista',
      unitFullPriceCents: 8000,
    });
    expect(useReservationStore.getState().SELECTED_ITEMS).toHaveLength(2);

    store.TOGGLE_SEAT({
      sectorId: 'sector-1',
      sectorName: 'Cadeira A',
      seatId: 'seat-1',
      seatCode: 'A1',
      unitFullPriceCents: 10000,
    });
    expect(useReservationStore.getState().SELECTED_ITEMS).toHaveLength(1);

    store.SET_EVENT('event-2');
    expect(useReservationStore.getState().SELECTED_ITEMS).toHaveLength(0);
    expect(useReservationStore.getState().EVENT_ID).toBe('event-2');
  });

  it('tracks active reservation and clears cleanly', () => {
    const store = useReservationStore.getState();
    store.SET_EVENT('event-1');
    store.SET_ACTIVE_RESERVATION('order-1', '2026-06-01T12:10:00.000Z');

    expect(useReservationStore.getState().ACTIVE_ORDER_ID).toBe('order-1');
    expect(useReservationStore.getState().EXPIRES_AT_ISO).toBe('2026-06-01T12:10:00.000Z');

    store.CLEAR_RESERVATION();
    expect(useReservationStore.getState().ACTIVE_ORDER_ID).toBeNull();
  });
});
