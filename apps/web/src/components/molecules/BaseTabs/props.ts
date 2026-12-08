import type { ReactNode } from 'react';

export interface ITabItem {
  value: string;
  label: string;
  content: ReactNode;
}

export interface IBaseTabsProps {
  value: string;
  items: readonly ITabItem[];
  onValueChange: (value: string) => void;
}
