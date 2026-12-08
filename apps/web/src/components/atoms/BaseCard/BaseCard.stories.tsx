import type { Meta, StoryObj } from '@storybook/react';
import { BaseCard } from './BaseCard';

const meta: Meta<typeof BaseCard> = {
  title: 'Atoms/BaseCard',
  component: BaseCard,
  tags: ['autodocs'],
  args: {
    title: 'Título do cartão',
    subtitle: 'Subtítulo descritivo',
    children: 'Conteúdo do cartão',
  },
};

export default meta;

type TStory = StoryObj<typeof BaseCard>;

export const Default: TStory = {};

export const WithoutHeader: TStory = {
  args: { title: undefined, subtitle: undefined },
};

export const LargePadding: TStory = {
  args: { padding: 'lg' },
};
