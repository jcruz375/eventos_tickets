import { SeatStatus } from '@eventos/graphql';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { SeatGrid } from './SeatGrid';

describe('SeatGrid', () => {
  it('calls onSeatClick for available seats and disables blocked/sold in inspect mode', () => {
    const onSeatClick = vi.fn();
    render(
      <SeatGrid
        gridConfig={{
          rows: ['A'],
          cols: 2,
          aisleAfterCols: [],
          aisleAfterRows: [],
          blockedCodes: ['A2'],
        }}
        seats={[
          {
            id: '1',
            rowLabel: 'A',
            colNumber: 1,
            code: 'A1',
            status: SeatStatus.Available,
            isBlocked: false,
          },
          {
            id: '2',
            rowLabel: 'A',
            colNumber: 2,
            code: 'A2',
            status: SeatStatus.Blocked,
            isBlocked: true,
          },
        ]}
        mode="inspect"
        onSeatClick={onSeatClick}
      />,
    );

    const a1 = screen.getByRole('button', { name: 'Assento A1 — Disponível' });
    const a2 = screen.getByRole('button', { name: 'Assento A2 — Bloqueado' });

    expect(a2).toBeDisabled();
    fireEvent.click(a1);
    expect(onSeatClick).toHaveBeenCalledTimes(1);
  });
});
