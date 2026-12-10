import { OfflineCheckinDb } from '@/lib/checkin/offlineCheckinDb';
import { InMemoryCheckinStoreDriver } from '@/lib/checkin/sqliteDriver';
import { buildTicketQrPayload } from '@/lib/totp/totp';
import { ScanDebouncer, validateTicketLocally } from './localScannerValidator';

describe('localScannerValidator', () => {
  const masterKey = '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef';
  const eventId = '11111111-1111-4111-8111-111111111111';
  const sectorPista = '22222222-2222-4222-8222-222222222222';
  const sectorVip = '33333333-3333-4333-8333-333333333333';
  const ticketId = '44444444-4444-4444-8444-444444444444';
  const secret = 'totp-secret-offline-123';
  const nowMs = 1_700_000_010_000;

  async function setupDb(
    status: 'ACTIVE' | 'CHECKED_IN' | 'CANCELLED' = 'ACTIVE',
  ): Promise<OfflineCheckinDb> {
    const driver = new InMemoryCheckinStoreDriver();
    const db = new OfflineCheckinDb(driver, async () => masterKey);
    await db.saveBundle([
      {
        ticketId,
        eventId,
        sectorId: sectorPista,
        sectorName: 'Pista',
        seatId: null,
        ownerName: 'Ana Costa',
        pricingTier: 'HALF',
        status,
        totpSecret: secret,
        transferVersion: 1,
        checkedInAt: status === 'CHECKED_IN' ? '2026-12-10T19:42:00.000Z' : null,
        checkedInGate: status === 'CHECKED_IN' ? 'Portão B' : null,
      },
    ]);
    return db;
  }

  it('approves valid QR (GREEN) and enqueues pending_sync', async () => {
    const db = await setupDb();
    const qrPayload = buildTicketQrPayload(ticketId, 1, secret, nowMs);

    const res = await validateTicketLocally(db, {
      qrPayload,
      eventId,
      gateSectorId: sectorPista,
      gateName: 'Portão A',
      nowMs,
    });

    expect(res.color).toBe('GREEN');
    expect(res.result).toBe('APPROVED');
    expect(res.ownerName).toBe('Ana Costa');
    expect(res.clientScanId).toBeTruthy();

    const pending = await db.getPendingScans(eventId);
    expect(pending).toHaveLength(1);
  });

  it('accepts +-30s clock skew and rejects +-60s', async () => {
    const db = await setupDb();
    const qrPayload = buildTicketQrPayload(ticketId, 1, secret, nowMs);

    const skewMinus30 = await validateTicketLocally(db, {
      qrPayload,
      eventId,
      gateSectorId: sectorPista,
      gateName: 'Portão A',
      nowMs: nowMs - 30_000,
    });
    expect(skewMinus30.color).toBe('GREEN');

    const db2 = await setupDb();
    const skewPlus60 = await validateTicketLocally(db2, {
      qrPayload,
      eventId,
      gateSectorId: sectorPista,
      gateName: 'Portão A',
      nowMs: nowMs + 60_000,
    });
    expect(skewPlus60.color).toBe('RED');
    expect(skewPlus60.result).toBe('EXPIRED_QR');
  });

  it('returns YELLOW WRONG_SECTOR without marking ticket as used', async () => {
    const db = await setupDb();
    const qrPayload = buildTicketQrPayload(ticketId, 1, secret, nowMs);

    const res = await validateTicketLocally(db, {
      qrPayload,
      eventId,
      gateSectorId: sectorVip,
      gateName: 'Portão VIP',
      nowMs,
    });

    expect(res.color).toBe('YELLOW');
    expect(res.result).toBe('WRONG_SECTOR');
    expect(await db.getPendingScans(eventId)).toHaveLength(0);
    expect((await db.getTicketById(ticketId))?.status).toBe('ACTIVE');
  });

  it('returns RED ALREADY_USED with gate info', async () => {
    const db = await setupDb('CHECKED_IN');
    const qrPayload = buildTicketQrPayload(ticketId, 1, secret, nowMs);

    const res = await validateTicketLocally(db, {
      qrPayload,
      eventId,
      gateSectorId: sectorPista,
      gateName: 'Portão A',
      nowMs,
    });

    expect(res.color).toBe('RED');
    expect(res.result).toBe('ALREADY_USED');
    expect(res.message).toContain('Portão B');
  });

  it('debounces identical QR payloads within 2 seconds', () => {
    const debouncer = new ScanDebouncer(2000);
    expect(debouncer.shouldProcess('qr-1', 1000)).toBe(true);
    expect(debouncer.shouldProcess('qr-1', 2500)).toBe(false);
    expect(debouncer.shouldProcess('qr-1', 3100)).toBe(true);
    debouncer.reset();
    expect(debouncer.shouldProcess('qr-1', 3200)).toBe(true);
  });
});
