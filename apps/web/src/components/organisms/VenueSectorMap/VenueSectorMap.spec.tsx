import { SectorAvailabilityStatus, SectorKind, SvgShapeKind } from '@eventos/graphql';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { VenueSectorMap } from './VenueSectorMap';

describe('VenueSectorMap', () => {
  it('renders sectors and supports keyboard selection and zoom', () => {
    const onSelectSector = vi.fn();
    render(
      <VenueSectorMap
        mapLayout={{ width: 800, height: 500, stageLabel: 'PALCO' }}
        sectors={[
          {
            id: 'sec-1',
            name: 'Pista',
            kind: SectorKind.GeneralAdmission,
            availableCount: 100,
            totalCapacity: 100,
            status: SectorAvailabilityStatus.Available,
            svgShape: { kind: SvgShapeKind.Rect, x: 50, y: 100, width: 200, height: 100 },
          },
        ]}
        onSelectSector={onSelectSector}
      />,
    );

    const sectorButton = screen.getByRole('button', { name: /Pista/i });
    fireEvent.keyDown(sectorButton, { key: 'Enter' });
    expect(onSelectSector).toHaveBeenCalledWith('sec-1');

    fireEvent.click(screen.getByRole('button', { name: '+' }));
    expect(screen.getByText('125%')).toBeInTheDocument();
  });
});
