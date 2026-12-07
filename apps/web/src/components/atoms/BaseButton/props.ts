import type { MouseEvent } from 'react';

export type TBaseButtonVariant = 'primary' | 'secondary' | 'danger';

export interface IBaseButtonProps {
  label: string;
  variant?: TBaseButtonVariant;
  isDisabled?: boolean;
  isLoading?: boolean;
  onClick?: (event: MouseEvent<HTMLButtonElement>) => void;
}
