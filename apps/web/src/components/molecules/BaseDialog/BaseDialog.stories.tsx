import type { Meta, StoryObj } from '@storybook/react';
import { BaseDialog } from './BaseDialog';

const meta: Meta<typeof BaseDialog> = {
  title: 'Molecules/BaseDialog',
  component: BaseDialog,
  tags: ['autodocs'],
};

export default meta;
type TStory = StoryObj<typeof BaseDialog>;

export const Open: TStory = {
  args: {
    isOpen: true,
    title: 'Configurar Setor',
    description: 'Defina capacidade e proporção de meia-entrada.',
    onOpenChange: () => undefined,
    children: 'Conteúdo do modal',
  },
};
