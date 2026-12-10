import { useStaffCheckinStore } from './index';

describe('useStaffCheckinStore', () => {
  beforeEach(() => {
    useStaffCheckinStore.getState().RESET_STAFF_STATE();
  });

  it('sets event and gate configuration and deduplicates conflicts', () => {
    const store = useStaffCheckinStore.getState();
    store.SET_EVENT_AND_GATE({
      eventId: 'e-1',
      eventTitle: 'Festival',
      gateName: 'Portão B',
      gateSectorId: 's-1',
      gateSectorName: 'Pista',
    });

    expect(useStaffCheckinStore.getState().GATE_NAME).toBe('Portão B');

    const conflict = {
      id: 'c-1',
      eventId: 'e-1',
      ticketId: 't-1',
      firstGate: 'Portão A',
      firstScannedAt: '2026-12-10T19:00:00.000Z',
      secondGate: 'Portão B',
      secondScannedAt: '2026-12-10T19:01:00.000Z',
      detectedAt: '2026-12-10T19:05:00.000Z',
    };

    store.ADD_CONFLICTS([conflict]);
    store.ADD_CONFLICTS([conflict]);
    expect(useStaffCheckinStore.getState().CONFLICTS).toHaveLength(1);
  });
});
