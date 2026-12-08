import { PricingTier } from '@eventos/graphql';
import type { Meta, StoryObj } from '@storybook/react';
import { ReservationSummaryPanel } from './ReservationSummaryPanel';

const meta: Meta<typeof ReservationSummaryPanel> = {
  title: 'Organisms/ReservationSummaryPanel',
  component: ReservationSummaryPanel,
  tags: ['autodocs'],
};

export default meta;

type TStory = StoryObj<typeof ReservationSummaryPanel>;

export const WithSelectedSeats: TStory = {
  args: {
    selectedItems: [
      {
        clientKey: 'seat:1',
        sectorId: 'sec-1',
        sectorName: 'Cadeira A',
        seatId: 'seat-1',
        seatCode: 'A1',
        pricingTier: PricingTier.Full,
        unitFullPriceCents: 18000,
      },
      {
        clientKey: 'seat:2',
        sectorId: 'sec-1',
        sectorName: 'Cadeira A',
        seatId: 'seat-2',
        seatCode: 'A2',
        pricingTier: PricingTier.Half,
        unitFullPriceCents: 18000,
      },
    ],
    activeReservation: null,
    maxTicketsPerCpf: 4,
    isAuthenticated: true,
    onChangePricingTier: () => undefined,
    onRemoveItem: () => undefined,
    onClearSelection: () => undefined,
    onReserve: () => undefined,
    onCancelReservation: () => undefined,
    onReservationExpire: () => undefined,
  },
};

export const ActiveReservation: TStory = {
  args: {
    selectedItems: [],
    activeReservation: {
      id: 'order-1',
      expiresAt: new Date(Date.now() + 580_000).toISOString(),
      totalCents: 27000,
      items: [
        {
          id: 'item-1',
          sectorName: 'Cadeira A',
          seatCode: 'A1',
          pricingTier: PricingTier.Full,
          unitPriceCents: 18000,
        },
        {
          id: 'item-2',
          sectorName: 'Cadeira A',
          seatCode: 'A2',
          pricingTier: PricingTier.Half,
          unitPriceCents: 9000,
        },
      ],
    },
    maxTicketsPerCpf: 4,
    isAuthenticated: true,
    onChangePricingTier: () => undefined,
    onRemoveItem: () => undefined,
    onClearSelection: () => undefined,
    onReserve: () => undefined,
    onCancelReservation: () => undefined,
    onReservationExpire: () => undefined,
  },
};
