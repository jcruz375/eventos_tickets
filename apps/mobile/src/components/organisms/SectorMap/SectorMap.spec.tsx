import React from 'react';
import { fireEvent, render } from '@testing-library/react-native';
import { SectorMap } from './SectorMap';
import type { IMobileSector } from '@/hooks/queries/useBuyerQueries';

const SECTORS: IMobileSector[] = [
  {
    id: 'sec-1',
    name: 'Plateia A',
    kind: 'SEATED',
    capacity: 10,
    availableCount: 8,
    activeBatchPriceCents: 15000,
    seats: [
      {
        id: 'seat-1',
        code: 'A1',
        rowLabel: 'A',
        colNumber: 1,
        status: 'AVAILABLE',
        isBlocked: false,
      },
      { id: 'seat-2', code: 'A2', rowLabel: 'A', colNumber: 2, status: 'SOLD', isBlocked: false },
    ],
  },
];

describe('SectorMap', () => {
  it('selects sector and toggles available seat', () => {
    const onSelectSector = jest.fn();
    const onToggleSeat = jest.fn();

    const { getByTestId } = render(
      <SectorMap
        sectors={SECTORS}
        selectedSectorId="sec-1"
        selectedSeatIds={[]}
        onSelectSector={onSelectSector}
        onToggleSeat={onToggleSeat}
      />,
    );

    fireEvent.press(getByTestId('sector-zone-sec-1'));
    expect(onSelectSector).toHaveBeenCalledWith('sec-1');

    fireEvent.press(getByTestId('seat-cell-seat-1'));
    expect(onToggleSeat).toHaveBeenCalledWith('seat-1');
  });
});
