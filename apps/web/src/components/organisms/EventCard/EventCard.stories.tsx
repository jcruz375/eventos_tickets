import { EventStatus } from '@eventos/graphql';
import type { Meta, StoryObj } from '@storybook/react';
import { EventCard } from './EventCard';

const meta: Meta<typeof EventCard> = {
  title: 'Organisms/EventCard',
  component: EventCard,
  tags: ['autodocs'],
};

export default meta;
type TStory = StoryObj<typeof EventCard>;

export const Default: TStory = {
  args: {
    title: 'Festival de Verão 2026',
    slug: 'festival-de-verao-2026',
    venueName: 'Arena Central',
    startsAt: '2026-07-01T20:00:00.000Z',
    status: EventStatus.Published,
    minPriceCents: 12000,
  },
};
