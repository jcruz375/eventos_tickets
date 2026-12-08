import type { Meta, StoryObj } from '@storybook/react';
import { BaseBadge } from './BaseBadge';

const meta: Meta<typeof BaseBadge> = {
  title: 'Atoms/BaseBadge',
  component: BaseBadge,
  tags: ['autodocs'],
};

export default meta;
type TStory = StoryObj<typeof BaseBadge>;

export const Primary: TStory = {
  args: { label: 'Publicado', variant: 'primary' },
};

export const Success: TStory = {
  args: { label: 'Disponível', variant: 'success' },
};

export const Warning: TStory = {
  args: { label: 'Últimas vagas', variant: 'warning' },
};

export const Danger: TStory = {
  args: { label: 'Esgotado', variant: 'danger' },
};
