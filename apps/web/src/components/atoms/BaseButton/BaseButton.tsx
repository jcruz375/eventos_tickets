'use client';

import type { MouseEvent, ReactElement } from 'react';
import { createBem } from '@/utils/bem';
import styles from './BaseButton.module.scss';
import { BASE_BUTTON_LOADING_LABEL } from './constants';
import type { IBaseButtonProps } from './props';

const bem = createBem(styles, 'base-button');

export function BaseButton({
  label,
  variant = 'primary',
  type = 'button',
  isDisabled = false,
  isLoading = false,
  isFullWidth = false,
  onClick,
}: IBaseButtonProps): ReactElement {
  const isInteractiveDisabled: boolean = isDisabled || isLoading;
  const buttonClassName: string = bem.block({
    [variant]: true,
    disabled: isInteractiveDisabled,
    'full-width': isFullWidth,
  });
  const labelClassName: string = bem.element('label');
  const displayLabel: string = isLoading ? BASE_BUTTON_LOADING_LABEL : label;

  const handleClick = (event: MouseEvent<HTMLButtonElement>): void => {
    if (isInteractiveDisabled) {
      return;
    }
    onClick?.(event);
  };

  return (
    <button
      type={type}
      className={buttonClassName}
      disabled={isInteractiveDisabled}
      aria-busy={isLoading}
      onClick={handleClick}
    >
      <span className={labelClassName}>{displayLabel}</span>
    </button>
  );
}
