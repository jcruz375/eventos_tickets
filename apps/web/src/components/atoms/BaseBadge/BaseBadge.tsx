'use client';

import type { ReactElement } from 'react';
import { createBem } from '@/utils/bem';
import styles from './BaseBadge.module.scss';
import type { IBaseBadgeProps } from './props';

const bem = createBem(styles, 'base-badge');

export function BaseBadge({ label, variant = 'neutral' }: IBaseBadgeProps): ReactElement {
  const badgeClassName: string = bem.block({ [variant]: true });

  return <span className={badgeClassName}>{label}</span>;
}
