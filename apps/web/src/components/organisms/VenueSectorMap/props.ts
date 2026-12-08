import type { SectorAvailabilityStatus, SectorKind, SvgShapeKind } from '@eventos/graphql';

export interface IMapRectData {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface IMapLayoutData {
  width: number;
  height: number;
  stageLabel?: string | null;
  stageRect?: IMapRectData | null;
}

export interface ISvgShapeData {
  kind: SvgShapeKind;
  x?: number | null;
  y?: number | null;
  width?: number | null;
  height?: number | null;
  points?: string | null;
  labelX?: number | null;
  labelY?: number | null;
}

export interface IVenueSectorItem {
  id: string;
  name: string;
  kind: SectorKind;
  availableCount: number;
  totalCapacity: number;
  status: SectorAvailabilityStatus;
  svgShape: ISvgShapeData;
}

export interface IVenueSectorMapProps {
  mapLayout: IMapLayoutData;
  sectors: readonly IVenueSectorItem[];
  selectedSectorId?: string | null;
  onSelectSector: (sectorId: string) => void;
}
