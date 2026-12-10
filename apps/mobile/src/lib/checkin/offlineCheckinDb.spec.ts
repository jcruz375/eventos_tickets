import { OfflineCheckinDb } from './offlineCheckinDb';
import { InMemoryCheckinStoreDriver } from './sqliteDriver';

describe('OfflineCheckinDb', () => {
  const masterKey = '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef';

  it('encrypts sensitive fields (ownerName and totpSecret) before persisting and decrypts on read', async () => {
    const driver = new InMemoryCheckinStoreDriver();
    const db = new OfflineCheckinDb(driver, async () => masterKey);

    await db.saveBundle([
      {
        ticketId: 't-1',
        eventId: 'e-1',
        sectorId: 's-1',
        sectorName: 'Pista',
        seatId: null,
        ownerName: 'Maria Oliveira',
        pricingTier: 'HALF',
        status: 'ACTIVE',
        totpSecret: 'super-secret-totp-key',
        transferVersion: 1,
        checkedInAt: null,
        checkedInGate: null,
      },
    ]);

    const rawRow = driver.tickets.get('t-1');
    expect(rawRow?.owner_name_enc).not.toContain('Maria');
    expect(rawRow?.totp_secret_enc).not.toContain('super-secret');

    const loaded = await db.getTicketById('t-1');
    expect(loaded?.ownerName).toBe('Maria Oliveira');
    expect(loaded?.totpSecret).toBe('super-secret-totp-key');
  });

  it('deduplicates pending_sync by clientScanId and updates stats', async () => {
    const driver = new InMemoryCheckinStoreDriver();
    const db = new OfflineCheckinDb(driver, async () => masterKey);

    await db.saveBundle([
      {
        ticketId: 't-1',
        eventId: 'e-1',
        sectorId: 's-1',
        sectorName: 'Pista',
        seatId: null,
        ownerName: 'Maria',
        pricingTier: 'FULL',
        status: 'ACTIVE',
        totpSecret: 'secret',
        transferVersion: 1,
        checkedInAt: null,
        checkedInGate: null,
      },
    ]);

    const scan = {
      clientScanId: 'scan-1',
      eventId: 'e-1',
      ticketId: 't-1',
      gateName: 'Portão A',
      gateSectorId: 's-1',
      scannedAt: '2026-12-10T19:00:00.000Z',
    };

    await db.markTicketCheckedInAndEnqueue(scan);
    await db.markTicketCheckedInAndEnqueue(scan);

    const pending = await db.getPendingScans('e-1');
    expect(pending).toHaveLength(1);

    const stats = await db.getBundleStats('e-1');
    expect(stats).toEqual({ totalTickets: 1, pendingSyncCount: 1 });

    await db.removeSyncedScans(['scan-1']);
    expect(await db.getPendingScans('e-1')).toHaveLength(0);
  });
});
