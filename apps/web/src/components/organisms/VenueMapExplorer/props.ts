import type { SectorAvailabilityStatus, SectorKind, TicketBatchStatus } from '@eventos/graphql';
import type { ISeatGridConfigData, ISeatGridItem } from '@/components/organisms/SeatGrid';
import type { IMapLayoutData, ISvgShapeData } from '@/components/organisms/VenueSectorMap';

export interface IExplorerBatchItem {
  id: string;
  name: string;
  sortOrder: number;
  priceCents: number;
  capacity: number;
  reservedCount: number;
  soldCount: number;
  status: TicketBatchStatus;
}

export interface IExplorerSectorItem {
  id: string;
  name: string;
  kind: SectorKind;
  capacity: number;
  halfPriceQuota: number;
  halfPriceAvailableCount: number;
  availableCount: number;
  status: SectorAvailabilityStatus;
  svgShape: ISvgShapeData;
  gridConfig?: ISeatGridConfigData | null;
  batches: readonly IExplorerBatchItem[];
  seats: readonly ISeatGridItem[];
}

export interface IVenueMapExplorerProps {
  mapLayout: IMapLayoutData;
  sectors: readonly IExplorerSectorItem[];
  selectedSeatCodes?: readonly string[];
  onToggleSeat?: (sector: IExplorerSectorItem, seat: ISeatGridItem) => void;
  onAddGeneralAdmission?: (sector: IExplorerSectorItem) => void;
}
