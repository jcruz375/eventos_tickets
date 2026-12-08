import {
  SeatStatus,
  SectorAvailabilityStatus,
  SectorKind,
  SvgShapeKind,
  TicketBatchStatus,
} from '@eventos/graphql';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { VenueMapExplorer } from './VenueMapExplorer';

describe('VenueMapExplorer', () => {
  it('navigates from Level 1 SVG sector map to Level 2 seat grid and back', () => {
    render(
      <VenueMapExplorer
        mapLayout={{ width: 800, height: 500, stageLabel: 'PALCO' }}
        sectors={[
          {
            id: 'sec-cadeira',
            name: 'Cadeira Numerada',
            kind: SectorKind.Seated,
            capacity: 2,
            halfPriceQuota: 0,
            halfPriceAvailableCount: 0,
            availableCount: 2,
            status: SectorAvailabilityStatus.Available,
            svgShape: { kind: SvgShapeKind.Rect, x: 100, y: 120, width: 200, height: 100 },
            gridConfig: {
              rows: ['A'],
              cols: 2,
              aisleAfterCols: [],
              aisleAfterRows: [],
              blockedCodes: [],
            },
            batches: [
              {
                id: 'b1',
                name: '1º Lote',
                sortOrder: 1,
                priceCents: 20000,
                capacity: 2,
                reservedCount: 0,
                soldCount: 0,
                status: TicketBatchStatus.Active,
              },
            ],
            seats: [
              {
                id: 's1',
                rowLabel: 'A',
                colNumber: 1,
                code: 'A1',
                status: SeatStatus.Available,
                isBlocked: false,
              },
            ],
          },
        ]}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: /Cadeira Numerada/i }));
    expect(screen.getByText('Nível 2 — Cadeira Numerada')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Assento A1 — Disponível' }));
    expect(screen.getByText(/Assento inspecionado:/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: '← Todos os setores' }));
    expect(screen.getByText('Nível 1 — Selecione um setor no mapa')).toBeInTheDocument();
  });
});
