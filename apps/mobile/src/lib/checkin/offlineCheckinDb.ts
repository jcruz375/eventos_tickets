import {
  decryptAes256Gcm,
  encryptAes256Gcm,
  getOrCreateCheckinMasterKey,
} from '@/lib/checkin/aes256Gcm';
import {
  createSqliteDriver,
  type ICheckinStorageDriver,
  type ICheckinTicketRow,
  type IPendingSyncRow,
} from '@/lib/checkin/sqliteDriver';

export interface IOfflineCheckinTicket {
  ticketId: string;
  eventId: string;
  sectorId: string;
  sectorName: string;
  seatId: string | null;
  ownerName: string;
  pricingTier: 'FULL' | 'HALF';
  status: 'ACTIVE' | 'CHECKED_IN' | 'CANCELLED' | 'CONFLICT_FLAGGED';
  totpSecret: string;
  transferVersion: number;
  checkedInAt: string | null;
  checkedInGate: string | null;
}

export interface IPendingCheckinScan {
  clientScanId: string;
  eventId: string;
  ticketId: string;
  gateName: string;
  gateSectorId: string;
  scannedAt: string;
}

export interface IOfflineBundleStats {
  totalTickets: number;
  pendingSyncCount: number;
}

export class OfflineCheckinDb {
  public constructor(
    private readonly driver: ICheckinStorageDriver = createSqliteDriver(),
    private readonly keyProvider: () => Promise<string> = getOrCreateCheckinMasterKey,
  ) {}

  public async saveBundle(tickets: readonly IOfflineCheckinTicket[]): Promise<void> {
    const key = await this.keyProvider();
    const rows: ICheckinTicketRow[] = tickets.map((ticket) => ({
      ticket_id: ticket.ticketId,
      event_id: ticket.eventId,
      sector_id: ticket.sectorId,
      sector_name: ticket.sectorName,
      seat_id: ticket.seatId,
      owner_name_enc: encryptAes256Gcm(ticket.ownerName, key),
      pricing_tier: ticket.pricingTier,
      status: ticket.status,
      totp_secret_enc: encryptAes256Gcm(ticket.totpSecret, key),
      transfer_version: ticket.transferVersion,
      checked_in_at: ticket.checkedInAt,
      checked_in_gate: ticket.checkedInGate,
    }));
    await this.driver.upsertTickets(rows);
  }

  public async getTicketById(ticketId: string): Promise<IOfflineCheckinTicket | null> {
    const row = await this.driver.getTicketById(ticketId);
    if (!row) {
      return null;
    }
    const key = await this.keyProvider();
    return {
      ticketId: row.ticket_id,
      eventId: row.event_id,
      sectorId: row.sector_id,
      sectorName: row.sector_name,
      seatId: row.seat_id,
      ownerName: decryptAes256Gcm(row.owner_name_enc, key),
      pricingTier: row.pricing_tier,
      status: row.status,
      totpSecret: decryptAes256Gcm(row.totp_secret_enc, key),
      transferVersion: row.transfer_version,
      checkedInAt: row.checked_in_at,
      checkedInGate: row.checked_in_gate,
    };
  }

  public async markTicketCheckedInAndEnqueue(scan: IPendingCheckinScan): Promise<void> {
    await this.driver.markTicketCheckedIn(scan.ticketId, scan.gateName, scan.scannedAt);
    const row: IPendingSyncRow = {
      client_scan_id: scan.clientScanId,
      event_id: scan.eventId,
      ticket_id: scan.ticketId,
      gate_name: scan.gateName,
      gate_sector_id: scan.gateSectorId,
      scanned_at: scan.scannedAt,
    };
    await this.driver.enqueuePendingSync(row);
  }

  public async getPendingScans(eventId: string): Promise<IPendingCheckinScan[]> {
    const rows = await this.driver.getPendingSyncs(eventId);
    return rows.map((row) => ({
      clientScanId: row.client_scan_id,
      eventId: row.event_id,
      ticketId: row.ticket_id,
      gateName: row.gate_name,
      gateSectorId: row.gate_sector_id,
      scannedAt: row.scanned_at,
    }));
  }

  public async removeSyncedScans(clientScanIds: readonly string[]): Promise<void> {
    await this.driver.deletePendingSyncs(clientScanIds);
  }

  public async applyDeltaTickets(tickets: readonly IOfflineCheckinTicket[]): Promise<void> {
    if (tickets.length === 0) {
      return;
    }
    await this.saveBundle(tickets);
  }

  public async getBundleStats(eventId: string): Promise<IOfflineBundleStats> {
    const [totalTickets, pendingSyncCount] = await Promise.all([
      this.driver.countTickets(eventId),
      this.driver.countPendingSyncs(eventId),
    ]);
    return { totalTickets, pendingSyncCount };
  }

  public async clearEventData(eventId: string): Promise<void> {
    await this.driver.clearEvent(eventId);
  }
}

export const offlineCheckinDb = new OfflineCheckinDb();
