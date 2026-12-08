import type { Meta, StoryObj } from '@storybook/react';
import { BaseTabs } from './BaseTabs';

const meta: Meta<typeof BaseTabs> = {
  title: 'Molecules/BaseTabs',
  component: BaseTabs,
  tags: ['autodocs'],
};

export default meta;
type TStory = StoryObj<typeof BaseTabs>;

export const Default: TStory = {
  args: {
    value: 'map',
    onValueChange: () => undefined,
    items: [
      { value: 'map', label: 'Mapa & Setores', content: 'Mapa interativo em 2 níveis' },
      { value: 'batches', label: 'Lotes e Preços', content: 'Tabela de lotes' },
    ],
  },
};
