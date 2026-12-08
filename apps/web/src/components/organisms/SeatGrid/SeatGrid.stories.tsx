import { SeatStatus } from '@eventos/graphql';
import type { Meta, StoryObj } from '@storybook/react';
import { SeatGrid } from './SeatGrid';

const meta: Meta<typeof SeatGrid> = {
  title: 'Organisms/SeatGrid',
  component: SeatGrid,
  tags: ['autodocs'],
};

export default meta;
type TStory = StoryObj<typeof SeatGrid>;

export const Default: TStory = {
  args: {
    gridConfig: {
      rows: ['A', 'B', 'C'],
      cols: 6,
      aisleAfterCols: [3],
      aisleAfterRows: ['B'],
      blockedCodes: ['C1', 'C6'],
    },
    seats: [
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
        status: SeatStatus.Reserved,
        isBlocked: false,
      },
      {
        id: '3',
        rowLabel: 'A',
        colNumber: 3,
        code: 'A3',
        status: SeatStatus.Sold,
        isBlocked: false,
      },
    ],
    selectedSeatCodes: ['A1'],
    mode: 'inspect',
    onSeatClick: () => undefined,
  },
};
