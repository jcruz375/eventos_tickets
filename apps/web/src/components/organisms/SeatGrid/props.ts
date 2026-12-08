import type { SeatStatus } from '@eventos/graphql';

export interface ISeatGridConfigData {
  rows: readonly string[];
  cols: number;
  aisleAfterCols: readonly number[];
  aisleAfterRows: readonly string[];
  blockedCodes: readonly string[];
}

export interface ISeatGridItem {
  id: string;
  rowLabel: string;
  colNumber: number;
  code: string;
  status: SeatStatus;
  isBlocked: boolean;
}

export type TSeatGridMode = 'inspect' | 'builder';

export interface ISeatGridProps {
  gridConfig: ISeatGridConfigData;
  seats: readonly ISeatGridItem[];
  selectedSeatCodes?: readonly string[];
  mode?: TSeatGridMode;
  onSeatClick?: (seat: ISeatGridItem) => void;
}
