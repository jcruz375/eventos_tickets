import type { TSectorKind } from '@/modules/catalog/domain/constants.js';
import { Sector } from '@/modules/catalog/domain/entities/Sector.js';
import type { TNewSectorRow, TSectorRow } from './schema.js';

export class SectorMapper {
  public static toDomain(row: TSectorRow): Sector {
    return Sector.reconstitute(
      {
        eventId: row.eventId,
        name: row.name,
        kind: row.kind as TSectorKind,
        capacity: row.capacity,
        halfPriceRatio: Number(row.halfPriceRatio),
        halfPriceQuota: row.halfPriceQuota,
        halfPriceReservedCount: row.halfPriceReservedCount,
        halfPriceSoldCount: row.halfPriceSoldCount,
        svgShape: row.svgShapeJson,
        gridConfig: row.gridConfigJson,
      },
      row.id,
    );
  }

  public static toPersistence(sector: Sector): TNewSectorRow {
    return {
      id: sector.id,
      eventId: sector.eventId,
      name: sector.name,
      kind: sector.kind,
      capacity: sector.capacity,
      halfPriceRatio: sector.halfPriceRatio.toFixed(2),
      halfPriceQuota: sector.halfPriceQuota,
      halfPriceReservedCount: sector.halfPriceReservedCount,
      halfPriceSoldCount: sector.halfPriceSoldCount,
      svgShapeJson: sector.svgShape,
      gridConfigJson: sector.gridConfig,
    };
  }
}
