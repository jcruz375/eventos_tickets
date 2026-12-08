import type { Meta, StoryObj } from '@storybook/react';
import { BaseSelect } from './BaseSelect';

const meta: Meta<typeof BaseSelect> = {
  title: 'Molecules/BaseSelect',
  component: BaseSelect,
  tags: ['autodocs'],
};

export default meta;
type TStory = StoryObj<typeof BaseSelect>;

export const Default: TStory = {
  args: {
    value: 'SEATED',
    ariaLabel: 'Tipo de setor',
    options: [
      { value: 'GENERAL_ADMISSION', label: 'Pista / Livre' },
      { value: 'SEATED', label: 'Cadeira Numerada' },
    ],
    onValueChange: () => undefined,
  },
};
