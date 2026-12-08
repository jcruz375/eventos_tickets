'use client';

import { SeatStatus } from '@eventos/graphql';
import type { ReactElement } from 'react';
import { createBem } from '@/utils/bem';
import { SEAT_STATUS_LABELS } from './constants';
import styles from './SeatGrid.module.scss';
import type { ISeatGridItem, ISeatGridProps } from './props';

const bem = createBem(styles, 'seat-grid');

function getSeatStateModifier(status: SeatStatus, isSelected: boolean): string {
  if (isSelected) {
    return 'selected';
  }
  if (status === SeatStatus.Reserved) {
    return 'reserved';
  }
  if (status === SeatStatus.Sold) {
    return 'sold';
  }
  if (status === SeatStatus.Blocked) {
    return 'blocked';
  }
  return 'available';
}

export function SeatGrid({
  gridConfig,
  seats,
  selectedSeatCodes = [],
  mode = 'inspect',
  onSeatClick,
}: ISeatGridProps): ReactElement {
  const rootClassName: string = bem.block();
  const stageClassName: string = bem.element('stage');
  const scrollClassName: string = bem.element('scroll');
  const rowsClassName: string = bem.element('rows');
  const rowLabelClassName: string = bem.element('row-label');
  const legendClassName: string = bem.element('legend');
  const legendItemClassName: string = bem.element('legend-item');

  const seatMap = new Map<string, ISeatGridItem>(seats.map((seat) => [seat.code, seat]));
  const selectedSet = new Set<string>(selectedSeatCodes);
  const aisleColsSet = new Set<number>(gridConfig.aisleAfterCols);
  const aisleRowsSet = new Set<string>(gridConfig.aisleAfterRows);

  const rowNodes: ReactElement[] = gridConfig.rows.map((rowLabel: string) => {
    const rowClassName: string = bem.element('row', {
      'aisle-after': aisleRowsSet.has(rowLabel),
    });

    const seatButtons: ReactElement[] = [];
    for (let col = 1; col <= gridConfig.cols; col += 1) {
      const code = `${rowLabel}${col}`;
      const seat: ISeatGridItem = seatMap.get(code) ?? {
        id: code,
        rowLabel,
        colNumber: col,
        code,
        status: gridConfig.blockedCodes.includes(code) ? SeatStatus.Blocked : SeatStatus.Available,
        isBlocked: gridConfig.blockedCodes.includes(code),
      };

      const isSelected = selectedSet.has(code);
      const stateMod = getSeatStateModifier(seat.status, isSelected);
      const seatClassName: string = bem.element('seat', {
        [stateMod]: true,
        'aisle-after': aisleColsSet.has(col),
      });

      const isDisabled =
        mode === 'inspect' &&
        (seat.status === SeatStatus.Reserved ||
          seat.status === SeatStatus.Sold ||
          seat.status === SeatStatus.Blocked);

      const ariaLabel = `Assento ${seat.code} — ${SEAT_STATUS_LABELS[seat.status]}`;

      seatButtons.push(
        <button
          key={seat.code}
          type="button"
          className={seatClassName}
          disabled={isDisabled}
          aria-label={ariaLabel}
          aria-pressed={isSelected}
          onClick={() => onSeatClick?.(seat)}
        >
          {seat.colNumber}
        </button>,
      );
    }

    return (
      <div key={rowLabel} className={rowClassName}>
        <span className={rowLabelClassName}>{rowLabel}</span>
        {seatButtons}
      </div>
    );
  });

  return (
    <div className={rootClassName}>
      <div className={stageClassName}>PALCO / FRENTE</div>
      <div className={scrollClassName}>
        <div className={rowsClassName}>{rowNodes}</div>
      </div>
      <div className={legendClassName}>
        <span className={legendItemClassName}>
          <span className={bem.element('swatch', { available: true })} />
          Disponível
        </span>
        <span className={legendItemClassName}>
          <span className={bem.element('swatch', { selected: true })} />
          Selecionado
        </span>
        <span className={legendItemClassName}>
          <span className={bem.element('swatch', { reserved: true })} />
          Reservado
        </span>
        <span className={legendItemClassName}>
          <span className={bem.element('swatch', { sold: true })} />
          Vendido
        </span>
        <span className={legendItemClassName}>
          <span className={bem.element('swatch', { blocked: true })} />
          Bloqueado
        </span>
      </div>
    </div>
  );
}
