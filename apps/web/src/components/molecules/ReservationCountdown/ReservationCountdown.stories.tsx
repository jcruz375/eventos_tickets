import type { Meta, StoryObj } from '@storybook/react';
import { ReservationCountdown } from './ReservationCountdown';

const meta: Meta<typeof ReservationCountdown> = {
  title: 'Molecules/ReservationCountdown',
  component: ReservationCountdown,
  tags: ['autodocs'],
};

export default meta;

type TStory = StoryObj<typeof ReservationCountdown>;

export const TenMinutes: TStory = {
  args: {
    expiresAtIso: new Date(Date.now() + 600_000).toISOString(),
  },
};

export const WarningUnderTwoMinutes: TStory = {
  args: {
    expiresAtIso: new Date(Date.now() + 90_000).toISOString(),
  },
};

export const Expired: TStory = {
  args: {
    expiresAtIso: new Date(Date.now() - 5_000).toISOString(),
  },
};
