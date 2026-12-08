import type { TTicketBatchStatus } from '@/modules/catalog/domain/constants.js';
import { TicketBatch } from '@/modules/catalog/domain/entities/TicketBatch.js';
import { Money } from '@/modules/catalog/domain/value-objects/Money.js';
import type { TNewTicketBatchRow, TTicketBatchRow } from './schema.js';

export class TicketBatchMapper {
  public static toDomain(row: TTicketBatchRow): TicketBatch {
    return TicketBatch.reconstitute(
      {
        sectorId: row.sectorId,
        name: row.name,
        sortOrder: row.sortOrder,
        price: Money.fromCents(row.priceCents),
        capacity: row.capacity,
        reservedCount: row.reservedCount,
        soldCount: row.soldCount,
        status: row.status as TTicketBatchStatus,
        startsAt: row.startsAt,
        endsAt: row.endsAt,
      },
      row.id,
    );
  }

  public static toPersistence(batch: TicketBatch): TNewTicketBatchRow {
    return {
      id: batch.id,
      sectorId: batch.sectorId,
      name: batch.name,
      sortOrder: batch.sortOrder,
      priceCents: batch.price.cents,
      capacity: batch.capacity,
      reservedCount: batch.reservedCount,
      soldCount: batch.soldCount,
      status: batch.status,
      startsAt: batch.startsAt,
      endsAt: batch.endsAt,
    };
  }
}
