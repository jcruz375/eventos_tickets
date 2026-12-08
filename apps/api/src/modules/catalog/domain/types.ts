import type { TSvgShapeKind } from '@/modules/catalog/domain/constants.js';

export interface IMapRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface IMapLayout {
  width: number;
  height: number;
  stageLabel?: string;
  stageRect?: IMapRect;
}

export interface ISvgShape {
  kind: TSvgShapeKind;
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  points?: string;
  labelX?: number;
  labelY?: number;
}

export interface IGridConfig {
  rows: string[];
  cols: number;
  aisleAfterCols: number[];
  aisleAfterRows: string[];
  blockedCodes: string[];
}
