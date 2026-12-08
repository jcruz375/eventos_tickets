import type { ReactNode } from 'react';

export type TBaseCardPadding = 'sm' | 'md' | 'lg';

export interface IBaseCardProps {
  title?: string;
  subtitle?: string;
  padding?: TBaseCardPadding;
  children: ReactNode;
}
