import type { Meta, StoryObj } from '@storybook/react';
import { WaitingRoomPanel } from '@/components/organisms/WaitingRoomPanel';

const meta: Meta<typeof WaitingRoomPanel> = {
  title: 'Organisms/WaitingRoomPanel',
  component: WaitingRoomPanel,
};

export default meta;
type TStory = StoryObj<typeof WaitingRoomPanel>;

export const InQueue: TStory = {
  args: {
    eventTitle: 'Festival @eventos 2026',
    phase: 'IN_QUEUE',
    position: 24,
    totalInQueue: 320,
    etaSeconds: 45,
    announcements: [
      {
        id: 'ann-1',
        eventId: 'evt-1',
        authorId: 'org-1',
        message: 'Abertura oficial realizada! Aguarde sua vez.',
        createdAt: '2026-12-08T20:00:00.000Z',
      },
    ],
    onJoinQueue: () => undefined,
  },
};
