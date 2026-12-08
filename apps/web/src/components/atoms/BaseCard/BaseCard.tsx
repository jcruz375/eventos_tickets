import type { ReactElement } from 'react';
import { createBem } from '@/utils/bem';
import styles from './BaseCard.module.scss';
import type { IBaseCardProps } from './props';

const bem = createBem(styles, 'base-card');

export function BaseCard({
  title,
  subtitle,
  padding = 'md',
  children,
}: IBaseCardProps): ReactElement {
  const rootClassName: string = bem.block({ [`padding-${padding}`]: true });
  const headerClassName: string = bem.element('header');
  const titleClassName: string = bem.element('title');
  const subtitleClassName: string = bem.element('subtitle');
  const bodyClassName: string = bem.element('body');

  const subtitleElement: ReactElement | null = subtitle ? (
    <p className={subtitleClassName}>{subtitle}</p>
  ) : null;

  const headerElement: ReactElement | null = title ? (
    <header className={headerClassName}>
      <h2 className={titleClassName}>{title}</h2>
      {subtitleElement}
    </header>
  ) : null;

  return (
    <section className={rootClassName}>
      {headerElement}
      <div className={bodyClassName}>{children}</div>
    </section>
  );
}
