import type { TBaseButtonVariant } from './props';

export const BASE_BUTTON_VARIANTS: readonly TBaseButtonVariant[] = [
  'primary',
  'secondary',
  'danger',
] as const;

export const BASE_BUTTON_LOADING_LABEL = 'Carregando...';
