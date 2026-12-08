import type { Meta, StoryObj } from '@storybook/react';
import { BaseButton } from './BaseButton';

const meta: Meta<typeof BaseButton> = {
  title: 'Atoms/BaseButton',
  component: BaseButton,
  tags: ['autodocs'],
  args: {
    label: 'Confirmar',
    variant: 'primary',
    isDisabled: false,
    isLoading: false,
  },
};

export default meta;

type TStory = StoryObj<typeof BaseButton>;

export const Primary: TStory = {};

export const Secondary: TStory = {
  args: {
    label: 'Voltar',
    variant: 'secondary',
  },
};

export const Danger: TStory = {
  args: {
    label: 'Cancelar pedido',
    variant: 'danger',
  },
};

export const Loading: TStory = {
  args: {
    isLoading: true,
  },
};

export const Disabled: TStory = {
  args: {
    isDisabled: true,
  },
};

export const FullWidth: TStory = {
  args: {
    isFullWidth: true,
    type: 'submit',
  },
};
