import type { Meta, StoryObj } from '@storybook/react';
import { BaseInput } from './BaseInput';

const meta: Meta<typeof BaseInput> = {
  title: 'Atoms/BaseInput',
  component: BaseInput,
  tags: ['autodocs'],
  args: {
    id: 'input-demo',
    name: 'demo',
    value: '',
    placeholder: 'Digite aqui',
    onChange: () => undefined,
  },
};

export default meta;

type TStory = StoryObj<typeof BaseInput>;

export const Default: TStory = {};

export const WithError: TStory = {
  args: { hasError: true, value: 'valor inválido' },
};

export const Disabled: TStory = {
  args: { isDisabled: true, value: 'somente leitura' },
};

export const Password: TStory = {
  args: { type: 'password', value: 'segredo123' },
};
