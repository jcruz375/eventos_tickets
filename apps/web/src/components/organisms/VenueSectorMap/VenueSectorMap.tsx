'use client';

import { SectorAvailabilityStatus, SvgShapeKind } from '@eventos/graphql';
import { useRef, useState, type KeyboardEvent, type PointerEvent, type ReactElement } from 'react';
import { BaseButton } from '@/components/atoms/BaseButton';
import { createBem } from '@/utils/bem';
import { AVAILABILITY_LABELS, MAX_ZOOM, MIN_ZOOM, ZOOM_STEP } from './constants';
import styles from './VenueSectorMap.module.scss';
import type { ISvgShapeData, IVenueSectorItem, IVenueSectorMapProps } from './props';

const bem = createBem(styles, 'venue-sector-map');

function getShapeCenter(shape: ISvgShapeData): { x: number; y: number } {
  if (typeof shape.labelX === 'number' && typeof shape.labelY === 'number') {
    return { x: shape.labelX, y: shape.labelY };
  }
  const x = shape.x ?? 0;
  const y = shape.y ?? 0;
  const width = shape.width ?? 160;
  const height = shape.height ?? 100;
  return { x: x + width / 2, y: y + height / 2 };
}

function getStatusModifier(status: SectorAvailabilityStatus): string {
  if (status === SectorAvailabilityStatus.Low) {
    return 'low';
  }
  if (status === SectorAvailabilityStatus.SoldOut) {
    return 'sold-out';
  }
  return 'available';
}

export function VenueSectorMap({
  mapLayout,
  sectors,
  selectedSectorId = null,
  onSelectSector,
}: IVenueSectorMapProps): ReactElement {
  const [zoom, setZoom] = useState<number>(1);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const dragOriginRef = useRef<{ x: number; y: number } | null>(null);

  const rootClassName: string = bem.block();
  const toolbarClassName: string = bem.element('toolbar');
  const controlsClassName: string = bem.element('controls');
  const zoomLabelClassName: string = bem.element('zoom-label');
  const viewportClassName: string = bem.element('viewport');
  const svgClassName: string = bem.element('svg');
  const stageClassName: string = bem.element('stage');
  const stageLabelClassName: string = bem.element('stage-label');
  const sectorLabelClassName: string = bem.element('sector-label');
  const legendClassName: string = bem.element('legend');
  const legendItemClassName: string = bem.element('legend-item');

  const handleZoomIn = (): void => {
    setZoom((prev) => Math.min(MAX_ZOOM, Number((prev + ZOOM_STEP).toFixed(2))));
  };

  const handleZoomOut = (): void => {
    setZoom((prev) => Math.max(MIN_ZOOM, Number((prev - ZOOM_STEP).toFixed(2))));
  };

  const handleResetView = (): void => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>): void => {
    dragOriginRef.current = { x: event.clientX - pan.x, y: event.clientY - pan.y };
  };

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>): void => {
    if (!dragOriginRef.current) {
      return;
    }
    setPan({
      x: event.clientX - dragOriginRef.current.x,
      y: event.clientY - dragOriginRef.current.y,
    });
  };

  const handlePointerUp = (): void => {
    dragOriginRef.current = null;
  };

  const handleSectorKeyDown = (event: KeyboardEvent<SVGGElement>, sectorId: string): void => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      onSelectSector(sectorId);
    }
  };

  const stageRect = mapLayout.stageRect;
  const stageNode: ReactElement | null = stageRect ? (
    <g>
      <rect
        x={stageRect.x}
        y={stageRect.y}
        width={stageRect.width}
        height={stageRect.height}
        className={stageClassName}
      />
      <text
        x={stageRect.x + stageRect.width / 2}
        y={stageRect.y + stageRect.height / 2}
        className={stageLabelClassName}
      >
        {mapLayout.stageLabel ?? 'PALCO'}
      </text>
    </g>
  ) : null;

  const sectorNodes: ReactElement[] = sectors.map((sector: IVenueSectorItem) => {
    const isSelected = sector.id === selectedSectorId;
    const statusMod = getStatusModifier(sector.status);
    const sectorClassName: string = bem.element('sector', {
      [statusMod]: !isSelected,
      selected: isSelected,
    });
    const center = getShapeCenter(sector.svgShape);
    const ariaLabel = `${sector.name} — ${AVAILABILITY_LABELS[sector.status]} (${sector.availableCount} de ${sector.totalCapacity} disponíveis)`;

    const shapeNode: ReactElement =
      sector.svgShape.kind === SvgShapeKind.Polygon && sector.svgShape.points ? (
        <polygon points={sector.svgShape.points} />
      ) : (
        <rect
          x={sector.svgShape.x ?? 0}
          y={sector.svgShape.y ?? 0}
          width={sector.svgShape.width ?? 160}
          height={sector.svgShape.height ?? 100}
          rx={8}
        />
      );

    return (
      <g
        key={sector.id}
        role="button"
        tabIndex={0}
        aria-label={ariaLabel}
        className={sectorClassName}
        onClick={() => onSelectSector(sector.id)}
        onKeyDown={(event) => handleSectorKeyDown(event, sector.id)}
      >
        {shapeNode}
        <text x={center.x} y={center.y} className={sectorLabelClassName}>
          {sector.name}
        </text>
      </g>
    );
  });

  const zoomPercent = `${Math.round(zoom * 100)}%`;
  const svgStyle = { transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})` };

  return (
    <div className={rootClassName}>
      <div className={toolbarClassName}>
        <div className={controlsClassName}>
          <BaseButton label="−" variant="secondary" onClick={handleZoomOut} />
          <span className={zoomLabelClassName}>{zoomPercent}</span>
          <BaseButton label="+" variant="secondary" onClick={handleZoomIn} />
          <BaseButton label="Resetar" variant="secondary" onClick={handleResetView} />
        </div>
        <div className={legendClassName}>
          <span className={legendItemClassName}>
            <span className={bem.element('swatch', { available: true })} />
            Disponível
          </span>
          <span className={legendItemClassName}>
            <span className={bem.element('swatch', { low: true })} />
            Últimas vagas
          </span>
          <span className={legendItemClassName}>
            <span className={bem.element('swatch', { 'sold-out': true })} />
            Esgotado
          </span>
          <span className={legendItemClassName}>
            <span className={bem.element('swatch', { selected: true })} />
            Selecionado
          </span>
        </div>
      </div>

      <div
        className={viewportClassName}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
      >
        <svg
          viewBox={`0 0 ${mapLayout.width} ${mapLayout.height}`}
          className={svgClassName}
          style={svgStyle}
          role="img"
          aria-label="Mapa de setores do evento"
        >
          {stageNode}
          {sectorNodes}
        </svg>
      </div>
    </div>
  );
}
