import { OfflineCheckinDb } from '@/lib/checkin/offlineCheckinDb';
import { InMemoryCheckinStoreDriver } from '@/lib/checkin/sqliteDriver';
import { useStaffCheckinStore } from '@/stores/staffCheckin';
import { StaffAutoSyncManager } from './autoSyncManager';

describe('StaffAutoSyncManager', () => {
  const masterKey = '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef';

  beforeEach(() => {
    useStaffCheckinStore.getState().RESET_STAFF_STATE();
  });

  it('syncs pending scans on reconnect, clears pending_sync, and records conflicts', async () => {
    const driver = new InMemoryCheckinStoreDriver();
    const db = new OfflineCheckinDb(driver, async () => masterKey);

    await db.saveBundle([
      {
        ticketId: 't-1',
        eventId: 'e-1',
        sectorId: 's-1',
        sectorName: 'Pista',
        seatId: null,
        ownerName: 'Lucas',
        pricingTier: 'FULL',
        status: 'ACTIVE',
        totpSecret: 'secret',
        transferVersion: 1,
        checkedInAt: null,
        checkedInGate: null,
      },
    ]);
    await db.markTicketCheckedInAndEnqueue({
      clientScanId: 'scan-1',
      eventId: 'e-1',
      ticketId: 't-1',
      gateName: 'Portão A',
      gateSectorId: 's-1',
      scannedAt: '2026-12-10T19:00:00.000Z',
    });

    useStaffCheckinStore.getState().SET_EVENT_AND_GATE({
      eventId: 'e-1',
      eventTitle: 'Show',
      gateName: 'Portão A',
      gateSectorId: 's-1',
      gateSectorName: 'Pista',
    });
    useStaffCheckinStore.getState().SET_ONLINE(false);

    const syncFn = jest.fn(async () => ({
      syncedCount: 1,
      nextCursor: '2026-12-10T19:05:00.000Z',
      results: [
        {
          clientScanId: 'scan-1',
          ticketId: 't-1',
          result: 'CONFLICT_OFFLINE',
          wasDuplicate: false,
        },
      ],
      conflicts: [
        {
          id: 'c-1',
          eventId: 'e-1',
          ticketId: 't-1',
          firstGate: 'Portão B',
          firstScannedAt: '2026-12-10T18:59:00.000Z',
          secondGate: 'Portão A',
          secondScannedAt: '2026-12-10T19:00:00.000Z',
          detectedAt: '2026-12-10T19:05:00.000Z',
        },
      ],
      deltaTickets: [],
    }));

    const manager = new StaffAutoSyncManager(db, () => useStaffCheckinStore.getState(), syncFn);
    await manager.onConnectivityChanged(true);

    expect(syncFn).toHaveBeenCalledTimes(1);
    expect(await db.getPendingScans('e-1')).toHaveLength(0);
    expect(useStaffCheckinStore.getState().CONFLICTS).toHaveLength(1);
    expect(useStaffCheckinStore.getState().PENDING_SYNC_COUNT).toBe(0);
  });
});
