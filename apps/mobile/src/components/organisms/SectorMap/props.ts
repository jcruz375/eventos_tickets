import type { IMobileSector } from '@/hooks/queries/useBuyerQueries';

export interface ISectorMapProps {
  sectors: readonly IMobileSector[];
  selectedSectorId: string | null;
  selectedSeatIds: readonly string[];
  onSelectSector: (sectorId: string) => void;
  onToggleSeat: (seatId: string) => void;
}
