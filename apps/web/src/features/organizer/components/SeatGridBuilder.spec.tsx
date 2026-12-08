import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { SeatGridBuilder } from './SeatGridBuilder';

describe('SeatGridBuilder', () => {
  it('toggles blocked seat and saves grid config', () => {
    const onSaveGrid = vi.fn().mockResolvedValue(undefined);
    render(
      <SeatGridBuilder
        sectorName="Cadeira Numerada"
        halfPriceRatio={0.4}
        initialGridConfig={{
          rows: ['A'],
          cols: 2,
          aisleAfterCols: [],
          aisleAfterRows: [],
          blockedCodes: [],
        }}
        onSaveGrid={onSaveGrid}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Assento A2 — Disponível' }));
    fireEvent.click(screen.getByRole('button', { name: 'Salvar Grade de Assentos' }));

    expect(onSaveGrid).toHaveBeenCalledWith({
      rows: ['A'],
      cols: 2,
      aisleAfterCols: [],
      aisleAfterRows: [],
      blockedCodes: ['A2'],
    });
  });
});
