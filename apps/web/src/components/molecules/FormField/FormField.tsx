import type { ReactElement } from 'react';
import { createBem } from '@/utils/bem';
import styles from './FormField.module.scss';
import type { IFormFieldProps } from './props';
import { getFieldErrorId, getFieldHintId } from './utils';

const bem = createBem(styles, 'form-field');

export function FormField({
  id,
  label,
  hint,
  error,
  isRequired = false,
  children,
}: IFormFieldProps): ReactElement {
  const rootClassName: string = bem.block({ invalid: Boolean(error) });
  const labelClassName: string = bem.element('label');
  const requiredClassName: string = bem.element('required');
  const hintClassName: string = bem.element('hint');
  const errorClassName: string = bem.element('error');

  const requiredElement: ReactElement | null = isRequired ? (
    <span className={requiredClassName} aria-hidden="true">
      *
    </span>
  ) : null;

  const hintElement: ReactElement | null = hint ? (
    <p id={getFieldHintId(id)} className={hintClassName}>
      {hint}
    </p>
  ) : null;

  const errorElement: ReactElement | null = error ? (
    <p id={getFieldErrorId(id)} className={errorClassName} role="alert">
      {error}
    </p>
  ) : null;

  return (
    <div className={rootClassName}>
      <label htmlFor={id} className={labelClassName}>
        {label}
        {requiredElement}
      </label>
      {children}
      {hintElement}
      {errorElement}
    </div>
  );
}
