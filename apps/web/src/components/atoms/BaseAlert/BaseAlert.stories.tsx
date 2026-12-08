import type { Meta, StoryObj } from '@storybook/react';
import { BaseAlert } from './BaseAlert';

const meta: Meta<typeof BaseAlert> = {
  title: 'Atoms/BaseAlert',
  component: BaseAlert,
  tags: ['autodocs'],
  args: {
    message: 'Mensagem de aviso para o usuário.',
    title: 'Atenção',
    variant: 'info',
  },
};

export default meta;

type TStory = StoryObj<typeof BaseAlert>;

export const Info: TStory = {};

export const Success: TStory = {
  args: { variant: 'success', title: 'Tudo certo' },
};

export const Warning: TStory = {
  args: { variant: 'warning' },
};

export const Danger: TStory = {
  args: { variant: 'danger', title: 'Erro' },
};
