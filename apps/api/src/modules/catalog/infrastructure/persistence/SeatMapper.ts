import type { TSeatStatus } from '@/modules/catalog/domain/constants.js';
import { Seat } from '@/modules/catalog/domain/entities/Seat.js';
import type { TNewSeatRow, TSeatRow } from './schema.js';

export class SeatMapper {
  public static toDomain(row: TSeatRow): Seat {
    return Seat.reconstitute(
      {
        sectorId: row.sectorId,
        rowLabel: row.rowLabel,
        colNumber: row.colNumber,
        code: row.code,
        status: row.status as TSeatStatus,
        isBlocked: row.isBlocked,
      },
      row.id,
    );
  }

  public static toPersistence(seat: Seat): TNewSeatRow {
    return {
      id: seat.id,
      sectorId: seat.sectorId,
      rowLabel: seat.rowLabel,
      colNumber: seat.colNumber,
      code: seat.code,
      status: seat.status,
      isBlocked: seat.isBlocked,
    };
  }
}
