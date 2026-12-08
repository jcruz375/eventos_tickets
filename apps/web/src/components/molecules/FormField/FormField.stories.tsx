import type { Meta, StoryObj } from '@storybook/react';
import { BaseInput } from '@/components/atoms/BaseInput';
import { FormField } from './FormField';

const meta: Meta<typeof FormField> = {
  title: 'Molecules/FormField',
  component: FormField,
  tags: ['autodocs'],
  args: {
    id: 'email',
    label: 'E-mail',
    hint: 'Usaremos para enviar seus ingressos.',
    children: <BaseInput id="email" name="email" value="" onChange={() => undefined} />,
  },
};

export default meta;

type TStory = StoryObj<typeof FormField>;

export const Default: TStory = {};

export const Required: TStory = {
  args: { isRequired: true },
};

export const WithError: TStory = {
  args: { error: 'E-mail inválido', hint: undefined },
};
