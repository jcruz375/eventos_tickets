import type { ReactElement } from 'react';
import { createBem } from '@/utils/bem';
import styles from './BaseAlert.module.scss';
import { BASE_ALERT_ASSERTIVE_VARIANTS } from './constants';
import type { IBaseAlertProps } from './props';

const bem = createBem(styles, 'base-alert');

export function BaseAlert({ message, title, variant = 'info' }: IBaseAlertProps): ReactElement {
  const rootClassName: string = bem.block({ [variant]: true });
  const titleClassName: string = bem.element('title');
  const messageClassName: string = bem.element('message');
  const role: 'alert' | 'status' = BASE_ALERT_ASSERTIVE_VARIANTS.includes(variant)
    ? 'alert'
    : 'status';

  const titleElement: ReactElement | null = title ? (
    <strong className={titleClassName}>{title}</strong>
  ) : null;

  return (
    <div className={rootClassName} role={role}>
      {titleElement}
      <span className={messageClassName}>{message}</span>
    </div>
  );
}
