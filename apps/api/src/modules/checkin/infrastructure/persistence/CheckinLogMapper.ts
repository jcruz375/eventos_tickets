import type { TCheckinResult } from '@/modules/checkin/domain/constants.js';
import { CheckinLog } from '@/modules/checkin/domain/entities/CheckinLog.js';
import type { TCheckinLogRow, TNewCheckinLogRow } from './schema.js';

export class CheckinLogMapper {
  public static toDomain(row: TCheckinLogRow): CheckinLog {
    return CheckinLog.reconstitute(
      {
        eventId: row.eventId,
        ticketId: row.ticketId,
        staffUserId: row.staffUserId,
        gateName: row.gateName,
        result: row.result as TCheckinResult,
        wasOffline: row.wasOffline,
        clientScanId: row.clientScanId,
        scannedAt: row.scannedAt,
        syncedAt: row.syncedAt,
      },
      row.id,
    );
  }

  public static toPersistence(log: CheckinLog): TNewCheckinLogRow {
    return {
      id: log.id,
      eventId: log.eventId,
      ticketId: log.ticketId,
      staffUserId: log.staffUserId,
      gateName: log.gateName,
      result: log.result,
      wasOffline: log.wasOffline,
      clientScanId: log.clientScanId,
      scannedAt: log.scannedAt,
      syncedAt: log.syncedAt,
    };
  }
}
