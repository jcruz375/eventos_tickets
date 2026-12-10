export interface ICheckinTicketRow {
  ticket_id: string;
  event_id: string;
  sector_id: string;
  sector_name: string;
  seat_id: string | null;
  owner_name_enc: string;
  pricing_tier: 'FULL' | 'HALF';
  status: 'ACTIVE' | 'CHECKED_IN' | 'CANCELLED' | 'CONFLICT_FLAGGED';
  totp_secret_enc: string;
  transfer_version: number;
  checked_in_at: string | null;
  checked_in_gate: string | null;
}

export interface IPendingSyncRow {
  client_scan_id: string;
  event_id: string;
  ticket_id: string;
  gate_name: string;
  gate_sector_id: string;
  scanned_at: string;
}

export interface ICheckinStorageDriver {
  init(): Promise<void>;
  upsertTickets(rows: readonly ICheckinTicketRow[]): Promise<void>;
  getTicketById(ticketId: string): Promise<ICheckinTicketRow | null>;
  markTicketCheckedIn(ticketId: string, gateName: string, checkedInAt: string): Promise<void>;
  enqueuePendingSync(row: IPendingSyncRow): Promise<void>;
  getPendingSyncs(eventId: string): Promise<IPendingSyncRow[]>;
  deletePendingSyncs(clientScanIds: readonly string[]): Promise<void>;
  countTickets(eventId: string): Promise<number>;
  countPendingSyncs(eventId: string): Promise<number>;
  clearEvent(eventId: string): Promise<void>;
}

interface IExpoSqliteDatabase {
  execAsync(sql: string): Promise<void>;
  runAsync(sql: string, params?: readonly unknown[]): Promise<unknown>;
  getFirstAsync<T>(sql: string, params?: readonly unknown[]): Promise<T | null>;
  getAllAsync<T>(sql: string, params?: readonly unknown[]): Promise<T[]>;
}

interface IExpoSqliteModule {
  openDatabaseAsync(name: string): Promise<IExpoSqliteDatabase>;
}

export class ExpoSqliteCheckinDriver implements ICheckinStorageDriver {
  private db: IExpoSqliteDatabase | null = null;

  public constructor(private readonly sqliteModule: IExpoSqliteModule) {}

  public async init(): Promise<void> {
    if (this.db) {
      return;
    }
    this.db = await this.sqliteModule.openDatabaseAsync('eventos_staff_checkin.db');
    await this.db.execAsync(`
      CREATE TABLE IF NOT EXISTS checkin_tickets (
        ticket_id TEXT PRIMARY KEY NOT NULL,
        event_id TEXT NOT NULL,
        sector_id TEXT NOT NULL,
        sector_name TEXT NOT NULL,
        seat_id TEXT,
        owner_name_enc TEXT NOT NULL,
        pricing_tier TEXT NOT NULL,
        status TEXT NOT NULL,
        totp_secret_enc TEXT NOT NULL,
        transfer_version INTEGER NOT NULL,
        checked_in_at TEXT,
        checked_in_gate TEXT
      );
      CREATE TABLE IF NOT EXISTS pending_sync (
        client_scan_id TEXT PRIMARY KEY NOT NULL,
        event_id TEXT NOT NULL,
        ticket_id TEXT NOT NULL,
        gate_name TEXT NOT NULL,
        gate_sector_id TEXT NOT NULL,
        scanned_at TEXT NOT NULL
      );
    `);
  }

  public async upsertTickets(rows: readonly ICheckinTicketRow[]): Promise<void> {
    await this.init();
    for (const row of rows) {
      await this.db!.runAsync(
        `INSERT OR REPLACE INTO checkin_tickets (
          ticket_id, event_id, sector_id, sector_name, seat_id, owner_name_enc,
          pricing_tier, status, totp_secret_enc, transfer_version, checked_in_at, checked_in_gate
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          row.ticket_id,
          row.event_id,
          row.sector_id,
          row.sector_name,
          row.seat_id,
          row.owner_name_enc,
          row.pricing_tier,
          row.status,
          row.totp_secret_enc,
          row.transfer_version,
          row.checked_in_at,
          row.checked_in_gate,
        ],
      );
    }
  }

  public async getTicketById(ticketId: string): Promise<ICheckinTicketRow | null> {
    await this.init();
    return this.db!.getFirstAsync<ICheckinTicketRow>(
      'SELECT * FROM checkin_tickets WHERE ticket_id = ? LIMIT 1',
      [ticketId],
    );
  }

  public async markTicketCheckedIn(
    ticketId: string,
    gateName: string,
    checkedInAt: string,
  ): Promise<void> {
    await this.init();
    await this.db!.runAsync(
      'UPDATE checkin_tickets SET status = ?, checked_in_gate = ?, checked_in_at = ? WHERE ticket_id = ?',
      ['CHECKED_IN', gateName, checkedInAt, ticketId],
    );
  }

  public async enqueuePendingSync(row: IPendingSyncRow): Promise<void> {
    await this.init();
    await this.db!.runAsync(
      `INSERT OR IGNORE INTO pending_sync (
        client_scan_id, event_id, ticket_id, gate_name, gate_sector_id, scanned_at
      ) VALUES (?, ?, ?, ?, ?, ?)`,
      [
        row.client_scan_id,
        row.event_id,
        row.ticket_id,
        row.gate_name,
        row.gate_sector_id,
        row.scanned_at,
      ],
    );
  }

  public async getPendingSyncs(eventId: string): Promise<IPendingSyncRow[]> {
    await this.init();
    return this.db!.getAllAsync<IPendingSyncRow>(
      'SELECT * FROM pending_sync WHERE event_id = ? ORDER BY scanned_at ASC',
      [eventId],
    );
  }

  public async deletePendingSyncs(clientScanIds: readonly string[]): Promise<void> {
    await this.init();
    for (const id of clientScanIds) {
      await this.db!.runAsync('DELETE FROM pending_sync WHERE client_scan_id = ?', [id]);
    }
  }

  public async countTickets(eventId: string): Promise<number> {
    await this.init();
    const row = await this.db!.getFirstAsync<{ total: number }>(
      'SELECT COUNT(*) as total FROM checkin_tickets WHERE event_id = ?',
      [eventId],
    );
    return row?.total ?? 0;
  }

  public async countPendingSyncs(eventId: string): Promise<number> {
    await this.init();
    const row = await this.db!.getFirstAsync<{ total: number }>(
      'SELECT COUNT(*) as total FROM pending_sync WHERE event_id = ?',
      [eventId],
    );
    return row?.total ?? 0;
  }

  public async clearEvent(eventId: string): Promise<void> {
    await this.init();
    await this.db!.runAsync('DELETE FROM checkin_tickets WHERE event_id = ?', [eventId]);
    await this.db!.runAsync('DELETE FROM pending_sync WHERE event_id = ?', [eventId]);
  }
}

export class InMemoryCheckinStoreDriver implements ICheckinStorageDriver {
  public readonly tickets = new Map<string, ICheckinTicketRow>();
  public readonly pendingSync = new Map<string, IPendingSyncRow>();

  public async init(): Promise<void> {}

  public async upsertTickets(rows: readonly ICheckinTicketRow[]): Promise<void> {
    for (const row of rows) {
      this.tickets.set(row.ticket_id, { ...row });
    }
  }

  public async getTicketById(ticketId: string): Promise<ICheckinTicketRow | null> {
    return this.tickets.get(ticketId) ?? null;
  }

  public async markTicketCheckedIn(
    ticketId: string,
    gateName: string,
    checkedInAt: string,
  ): Promise<void> {
    const existing = this.tickets.get(ticketId);
    if (!existing) {
      return;
    }
    this.tickets.set(ticketId, {
      ...existing,
      status: 'CHECKED_IN',
      checked_in_gate: gateName,
      checked_in_at: checkedInAt,
    });
  }

  public async enqueuePendingSync(row: IPendingSyncRow): Promise<void> {
    if (!this.pendingSync.has(row.client_scan_id)) {
      this.pendingSync.set(row.client_scan_id, { ...row });
    }
  }

  public async getPendingSyncs(eventId: string): Promise<IPendingSyncRow[]> {
    return Array.from(this.pendingSync.values())
      .filter((row) => row.event_id === eventId)
      .sort((a, b) => a.scanned_at.localeCompare(b.scanned_at));
  }

  public async deletePendingSyncs(clientScanIds: readonly string[]): Promise<void> {
    for (const id of clientScanIds) {
      this.pendingSync.delete(id);
    }
  }

  public async countTickets(eventId: string): Promise<number> {
    return Array.from(this.tickets.values()).filter((t) => t.event_id === eventId).length;
  }

  public async countPendingSyncs(eventId: string): Promise<number> {
    return Array.from(this.pendingSync.values()).filter((p) => p.event_id === eventId).length;
  }

  public async clearEvent(eventId: string): Promise<void> {
    for (const [key, value] of this.tickets.entries()) {
      if (value.event_id === eventId) {
        this.tickets.delete(key);
      }
    }
    for (const [key, value] of this.pendingSync.entries()) {
      if (value.event_id === eventId) {
        this.pendingSync.delete(key);
      }
    }
  }
}

export function createSqliteDriver(): ICheckinStorageDriver {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const sqlite = require('expo-sqlite') as IExpoSqliteModule;
    if (sqlite && typeof sqlite.openDatabaseAsync === 'function') {
      return new ExpoSqliteCheckinDriver(sqlite);
    }
  } catch {
    // Fallback when expo-sqlite is not installed or running in Jest.
  }
  return new InMemoryCheckinStoreDriver();
}
