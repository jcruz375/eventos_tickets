'use client';

import { SeatStatus, type GridConfigInput } from '@eventos/graphql';
import { useState, type ReactElement } from 'react';
import { BaseButton } from '@/components/atoms/BaseButton';
import { BaseInput } from '@/components/atoms/BaseInput';
import { FormField } from '@/components/molecules/FormField';
import { SeatGrid, type ISeatGridItem } from '@/components/organisms/SeatGrid';
import { createBem } from '@/utils/bem';
import styles from './SeatGridBuilder.module.scss';

const bem = createBem(styles, 'seat-grid-builder');

export interface ISeatGridBuilderProps {
  sectorName: string;
  initialGridConfig?: GridConfigInput | null;
  halfPriceRatio: number;
  isSaving?: boolean;
  onSaveGrid: (gridConfig: GridConfigInput) => Promise<void>;
}

export function SeatGridBuilder({
  sectorName,
  initialGridConfig,
  halfPriceRatio,
  isSaving = false,
  onSaveGrid,
}: ISeatGridBuilderProps): ReactElement {
  const [rowsText, setRowsText] = useState<string>(initialGridConfig?.rows.join(',') ?? 'A,B,C,D');
  const [colsText, setColsText] = useState<string>(String(initialGridConfig?.cols ?? 6));
  const [aisleColsText, setAisleColsText] = useState<string>(
    initialGridConfig?.aisleAfterCols.join(',') ?? '3',
  );
  const [blockedCodes, setBlockedCodes] = useState<string[]>(initialGridConfig?.blockedCodes ?? []);

  const rootClassName: string = bem.block();
  const controlsClassName: string = bem.element('controls');
  const summaryClassName: string = bem.element('summary');

  const rows = rowsText
    .split(',')
    .map((r) => r.trim().toUpperCase())
    .filter(Boolean);
  const cols = Math.min(50, Math.max(1, Number.parseInt(colsText, 10) || 1));
  const aisleAfterCols = aisleColsText
    .split(',')
    .map((c) => Number.parseInt(c.trim(), 10))
    .filter((c) => Number.isInteger(c) && c >= 1 && c < cols);

  const blockedSet = new Set(blockedCodes);
  const previewSeats: ISeatGridItem[] = [];
  for (const rowLabel of rows) {
    for (let col = 1; col <= cols; col += 1) {
      const code = `${rowLabel}${col}`;
      const isBlocked = blockedSet.has(code);
      previewSeats.push({
        id: code,
        rowLabel,
        colNumber: col,
        code,
        status: isBlocked ? SeatStatus.Blocked : SeatStatus.Available,
        isBlocked,
      });
    }
  }

  const activeCapacity = previewSeats.filter((s) => !s.isBlocked).length;
  const halfPriceQuota = Math.floor(activeCapacity * halfPriceRatio);

  const handleToggleSeat = (seat: ISeatGridItem): void => {
    setBlockedCodes((prev) =>
      prev.includes(seat.code) ? prev.filter((c) => c !== seat.code) : [...prev, seat.code],
    );
  };

  const handleSave = (): void => {
    void onSaveGrid({
      rows,
      cols,
      aisleAfterCols,
      aisleAfterRows: [],
      blockedCodes,
    });
  };

  return (
    <div className={rootClassName}>
      <strong>Construtor Visual da Grade — {sectorName}</strong>
      <div className={controlsClassName}>
        <FormField id="grid-rows" label="Fileiras (separadas por vírgula)">
          <BaseInput id="grid-rows" name="rows" value={rowsText} onChange={setRowsText} />
        </FormField>
        <FormField id="grid-cols" label="Colunas">
          <BaseInput
            id="grid-cols"
            name="cols"
            type="number"
            value={colsText}
            onChange={setColsText}
          />
        </FormField>
        <FormField id="grid-aisles" label="Corredor após colunas">
          <BaseInput
            id="grid-aisles"
            name="aisleAfterCols"
            value={aisleColsText}
            onChange={setAisleColsText}
          />
        </FormField>
      </div>

      <SeatGrid
        gridConfig={{
          rows,
          cols,
          aisleAfterCols,
          aisleAfterRows: [],
          blockedCodes,
        }}
        seats={previewSeats}
        mode="builder"
        onSeatClick={handleToggleSeat}
      />

      <div className={summaryClassName}>
        <span>
          Assentos ativos: <strong>{activeCapacity}</strong> · Bloqueados:{' '}
          <strong>{blockedCodes.length}</strong> · Cota meia-entrada:{' '}
          <strong>{halfPriceQuota}</strong> (clique nos assentos para bloquear/desbloquear)
        </span>
        <BaseButton
          label="Salvar Grade de Assentos"
          variant="primary"
          isLoading={isSaving}
          onClick={handleSave}
        />
      </div>
    </div>
  );
}
