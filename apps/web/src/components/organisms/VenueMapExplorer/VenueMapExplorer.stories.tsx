import {
  SeatStatus,
  SectorAvailabilityStatus,
  SectorKind,
  SvgShapeKind,
  TicketBatchStatus,
} from '@eventos/graphql';
import type { Meta, StoryObj } from '@storybook/react';
import { VenueMapExplorer } from './VenueMapExplorer';

const meta: Meta<typeof VenueMapExplorer> = {
  title: 'Organisms/VenueMapExplorer',
  component: VenueMapExplorer,
  tags: ['autodocs'],
};

export default meta;
type TStory = StoryObj<typeof VenueMapExplorer>;

export const PistaCamaroteECadeiraNumerada: TStory = {
  args: {
    mapLayout: {
      width: 800,
      height: 500,
      stageLabel: 'PALCO PRINCIPAL',
      stageRect: { x: 200, y: 20, width: 400, height: 60 },
    },
    sectors: [
      {
        id: 'sec-pista',
        name: 'Pista',
        kind: SectorKind.GeneralAdmission,
        capacity: 500,
        halfPriceQuota: 200,
        halfPriceAvailableCount: 180,
        availableCount: 380,
        status: SectorAvailabilityStatus.Available,
        svgShape: { kind: SvgShapeKind.Rect, x: 140, y: 120, width: 520, height: 140 },
        batches: [
          {
            id: 'b1',
            name: '1º Lote',
            sortOrder: 1,
            priceCents: 12000,
            capacity: 500,
            reservedCount: 20,
            soldCount: 100,
            status: TicketBatchStatus.Active,
          },
        ],
        seats: [],
      },
      {
        id: 'sec-camarote',
        name: 'Camarote',
        kind: SectorKind.GeneralAdmission,
        capacity: 100,
        halfPriceQuota: 40,
        halfPriceAvailableCount: 5,
        availableCount: 12,
        status: SectorAvailabilityStatus.Low,
        svgShape: { kind: SvgShapeKind.Rect, x: 60, y: 290, width: 220, height: 150 },
        batches: [
          {
            id: 'b2',
            name: 'Lote Único VIP',
            sortOrder: 1,
            priceCents: 35000,
            capacity: 100,
            reservedCount: 8,
            soldCount: 80,
            status: TicketBatchStatus.Active,
          },
        ],
        seats: [],
      },
      {
        id: 'sec-cadeira',
        name: 'Cadeira Numerada',
        kind: SectorKind.Seated,
        capacity: 10,
        halfPriceQuota: 4,
        halfPriceAvailableCount: 4,
        availableCount: 8,
        status: SectorAvailabilityStatus.Available,
        svgShape: { kind: SvgShapeKind.Rect, x: 320, y: 290, width: 420, height: 150 },
        gridConfig: {
          rows: ['A', 'B'],
          cols: 6,
          aisleAfterCols: [3],
          aisleAfterRows: [],
          blockedCodes: ['B1', 'B6'],
        },
        batches: [
          {
            id: 'b3',
            name: '1º Lote Plateia',
            sortOrder: 1,
            priceCents: 22000,
            capacity: 10,
            reservedCount: 1,
            soldCount: 1,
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
          {
            id: 's2',
            rowLabel: 'A',
            colNumber: 2,
            code: 'A2',
            status: SeatStatus.Sold,
            isBlocked: false,
          },
          {
            id: 's3',
            rowLabel: 'A',
            colNumber: 3,
            code: 'A3',
            status: SeatStatus.Reserved,
            isBlocked: false,
          },
          {
            id: 's4',
            rowLabel: 'B',
            colNumber: 1,
            code: 'B1',
            status: SeatStatus.Blocked,
            isBlocked: true,
          },
          {
            id: 's5',
            rowLabel: 'B',
            colNumber: 6,
            code: 'B6',
            status: SeatStatus.Blocked,
            isBlocked: true,
          },
        ],
      },
    ],
  },
};
