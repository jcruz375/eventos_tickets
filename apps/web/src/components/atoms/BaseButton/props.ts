import type { MouseEvent } from 'react';

export type TBaseButtonVariant = 'primary' | 'secondary' | 'danger';
export type TBaseButtonType = 'button' | 'submit' | 'reset';

export interface IBaseButtonProps {
  label: string;
  variant?: TBaseButtonVariant;
  type?: TBaseButtonType;
  isDisabled?: boolean;
  isLoading?: boolean;
  isFullWidth?: boolean;
  onClick?: (event: MouseEvent<HTMLButtonElement>) => void;
}
