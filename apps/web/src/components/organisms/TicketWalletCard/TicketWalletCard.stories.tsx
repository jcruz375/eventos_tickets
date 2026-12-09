import { PricingTier, TicketStatus } from '@eventos/graphql';
import type { Meta, StoryObj } from '@storybook/react';
import { TicketWalletCard } from './TicketWalletCard';

const meta: Meta<typeof TicketWalletCard> = {
  title: 'Organisms/TicketWalletCard',
  component: TicketWalletCard,
};

export default meta;
type TStory = StoryObj<typeof TicketWalletCard>;

export const Active: TStory = {
  args: {
    id: '11111111-1111-4111-8111-111111111111',
    eventTitle: 'Festival de Verão',
    eventVenueName: 'Arena Central',
    eventStartsAt: '2026-08-01T20:00:00.000Z',
    sectorName: 'Cadeira A',
    seatCode: 'A12',
    ownerName: 'Maria Silva',
    pricingTier: PricingTier.Full,
    status: TicketStatus.Active,
    transferVersion: 1,
  },
};

export const Cancelled: TStory = {
  args: {
    ...Active.args,
    pricingTier: PricingTier.Half,
    status: TicketStatus.Cancelled,
  },
};
