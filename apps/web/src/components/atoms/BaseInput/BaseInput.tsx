'use client';

import type { ChangeEvent, ReactElement } from 'react';
import { createBem } from '@/utils/bem';
import styles from './BaseInput.module.scss';
import type { IBaseInputProps } from './props';

const bem = createBem(styles, 'base-input');

export function BaseInput({
  id,
  name,
  value,
  type = 'text',
  placeholder,
  autoComplete,
  hasError = false,
  isDisabled = false,
  isRequired = false,
  ariaDescribedBy,
  onChange,
  onBlur,
}: IBaseInputProps): ReactElement {
  const inputClassName: string = bem.block({ error: hasError, disabled: isDisabled });

  const handleChange = (event: ChangeEvent<HTMLInputElement>): void => {
    onChange(event.target.value);
  };

  const handleBlur = (): void => {
    onBlur?.();
  };

  return (
    <input
      id={id}
      name={name}
      type={type}
      value={value}
      placeholder={placeholder}
      autoComplete={autoComplete}
      className={inputClassName}
      disabled={isDisabled}
      required={isRequired}
      aria-invalid={hasError}
      aria-describedby={ariaDescribedBy}
      onChange={handleChange}
      onBlur={handleBlur}
    />
  );
}
