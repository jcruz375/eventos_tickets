import type { Meta, StoryObj } from '@storybook/react';
import { TheHeader } from './TheHeader';

const meta: Meta<typeof TheHeader> = {
  title: 'Organisms/TheHeader',
  component: TheHeader,
  tags: ['autodocs'],
  args: {
    user: null,
    isLoading: false,
    onLogout: () => undefined,
  },
};

export default meta;

type TStory = StoryObj<typeof TheHeader>;

export const Guest: TStory = {};

export const Buyer: TStory = {
  args: { user: { name: 'Maria Silva', role: 'BUYER' } },
};

export const Organizer: TStory = {
  args: { user: { name: 'João Produtor', role: 'ORGANIZER' } },
};

export const Loading: TStory = {
  args: { isLoading: true },
};
