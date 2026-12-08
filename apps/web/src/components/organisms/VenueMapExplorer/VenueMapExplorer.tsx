'use client';

import { SectorKind, TicketBatchStatus } from '@eventos/graphql';
import { useState, type ReactElement } from 'react';
import { BaseBadge } from '@/components/atoms/BaseBadge';
import { BaseButton } from '@/components/atoms/BaseButton';
import { SeatGrid, type ISeatGridItem } from '@/components/organisms/SeatGrid';
import { VenueSectorMap, type IVenueSectorItem } from '@/components/organisms/VenueSectorMap';
import { createBem } from '@/utils/bem';
import { formatCurrencyCents } from '@/utils/format';
import styles from './VenueMapExplorer.module.scss';
import type { IExplorerBatchItem, IExplorerSectorItem, IVenueMapExplorerProps } from './props';

const bem = createBem(styles, 'venue-map-explorer');

export function VenueMapExplorer({
  mapLayout,
  sectors,
  selectedSeatCodes,
  onToggleSeat,
  onAddGeneralAdmission,
}: IVenueMapExplorerProps): ReactElement {
  const [selectedSectorId, setSelectedSectorId] = useState<string | null>(null);
  const [inspectedSeat, setInspectedSeat] = useState<ISeatGridItem | null>(null);

  const rootClassName: string = bem.block();
  const headerClassName: string = bem.element('header');
  const titleClassName: string = bem.element('title');
  const detailClassName: string = bem.element('detail');
  const metaRowClassName: string = bem.element('meta-row');
  const batchesClassName: string = bem.element('batches');
  const batchCardClassName: string = bem.element('batch-card');
  const batchNameClassName: string = bem.element('batch-name');
  const batchPriceClassName: string = bem.element('batch-price');
  const batchHalfClassName: string = bem.element('batch-half');
  const inspectedClassName: string = bem.element('inspected');

  const selectedSector: IExplorerSectorItem | null =
    sectors.find((sector) => sector.id === selectedSectorId) ?? null;

  const mapSectors: IVenueSectorItem[] = sectors.map((sector) => ({
    id: sector.id,
    name: sector.name,
    kind: sector.kind,
    availableCount: sector.availableCount,
    totalCapacity: sector.capacity,
    status: sector.status,
    svgShape: sector.svgShape,
  }));

  const handleSelectSector = (sectorId: string): void => {
    setSelectedSectorId(sectorId);
    setInspectedSeat(null);
  };

  const handleBackToSectors = (): void => {
    setSelectedSectorId(null);
    setInspectedSeat(null);
  };

  const handleSeatClick = (seat: ISeatGridItem): void => {
    setInspectedSeat(seat);
    if (selectedSector && onToggleSeat) {
      onToggleSeat(selectedSector, seat);
    }
  };

  const handleAddGaClick = (): void => {
    if (selectedSector && onAddGeneralAdmission) {
      onAddGeneralAdmission(selectedSector);
    }
  };

  if (!selectedSector) {
    return (
      <div className={rootClassName}>
        <div className={headerClassName}>
          <h3 className={titleClassName}>Nível 1 — Selecione um setor no mapa</h3>
        </div>
        <VenueSectorMap
          mapLayout={mapLayout}
          sectors={mapSectors}
          selectedSectorId={selectedSectorId}
          onSelectSector={handleSelectSector}
        />
      </div>
    );
  }

  const batchCards: ReactElement[] = selectedSector.batches.map((batch: IExplorerBatchItem) => {
    const isActive = batch.status === TicketBatchStatus.Active;
    const halfCents = Math.floor(batch.priceCents / 2);
    return (
      <div key={batch.id} className={batchCardClassName}>
        <span className={batchNameClassName}>{batch.name}</span>
        <span className={batchPriceClassName}>{formatCurrencyCents(batch.priceCents)}</span>
        <span className={batchHalfClassName}>Meia-entrada: {formatCurrencyCents(halfCents)}</span>
        <BaseBadge
          label={isActive ? 'Ativo' : batch.status}
          variant={isActive ? 'success' : 'neutral'}
        />
      </div>
    );
  });

  const activeSeatCodes: readonly string[] =
    selectedSeatCodes ?? (inspectedSeat ? [inspectedSeat.code] : []);
  const inspectedPrefix: string = onToggleSeat ? 'Assento selecionado:' : 'Assento inspecionado:';

  const isSeatedWithGrid =
    selectedSector.kind === SectorKind.Seated && Boolean(selectedSector.gridConfig);

  const levelTwoContent: ReactElement =
    isSeatedWithGrid && selectedSector.gridConfig ? (
      <>
        <SeatGrid
          gridConfig={selectedSector.gridConfig}
          seats={selectedSector.seats}
          selectedSeatCodes={activeSeatCodes}
          mode="inspect"
          onSeatClick={handleSeatClick}
        />
        {inspectedSeat ? (
          <div className={inspectedClassName}>
            {inspectedPrefix} <strong>{inspectedSeat.code}</strong> (Fileira{' '}
            {inspectedSeat.rowLabel}, Coluna {inspectedSeat.colNumber})
          </div>
        ) : null}
      </>
    ) : (
      <div className={inspectedClassName}>
        <span>
          Setor de admissão geral (sem assento marcado). Disponibilidade:{' '}
          <strong>
            {selectedSector.availableCount} / {selectedSector.capacity}
          </strong>
          .
        </span>
        {onAddGeneralAdmission && selectedSector.availableCount > 0 ? (
          <BaseButton label="Adicionar ingresso" variant="primary" onClick={handleAddGaClick} />
        ) : null}
      </div>
    );

  return (
    <div className={rootClassName}>
      <div className={headerClassName}>
        <h3 className={titleClassName}>Nível 2 — {selectedSector.name}</h3>
        <BaseButton label="← Todos os setores" variant="secondary" onClick={handleBackToSectors} />
      </div>

      <div className={detailClassName}>
        <div className={metaRowClassName}>
          <span>
            Disponíveis: <strong>{selectedSector.availableCount}</strong> de{' '}
            {selectedSector.capacity}
          </span>
          <span>
            Cota Meia-Entrada (40%): <strong>{selectedSector.halfPriceAvailableCount}</strong> de{' '}
            {selectedSector.halfPriceQuota}
          </span>
        </div>

        <div className={batchesClassName}>{batchCards}</div>
        {levelTwoContent}
      </div>
    </div>
  );
}
