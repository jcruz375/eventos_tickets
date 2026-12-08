'use client';

import * as Tabs from '@radix-ui/react-tabs';
import type { ReactElement } from 'react';
import { createBem } from '@/utils/bem';
import styles from './BaseTabs.module.scss';
import type { IBaseTabsProps } from './props';

const bem = createBem(styles, 'base-tabs');

export function BaseTabs({ value, items, onValueChange }: IBaseTabsProps): ReactElement {
  const rootClassName: string = bem.block();
  const listClassName: string = bem.element('list');
  const triggerClassName: string = bem.element('trigger');
  const panelClassName: string = bem.element('panel');

  const triggers: ReactElement[] = items.map((item) => (
    <Tabs.Trigger key={item.value} value={item.value} className={triggerClassName}>
      {item.label}
    </Tabs.Trigger>
  ));

  const panels: ReactElement[] = items.map((item) => (
    <Tabs.Content key={item.value} value={item.value} className={panelClassName}>
      {item.content}
    </Tabs.Content>
  ));

  return (
    <Tabs.Root value={value} onValueChange={onValueChange} className={rootClassName}>
      <Tabs.List className={listClassName}>{triggers}</Tabs.List>
      {panels}
    </Tabs.Root>
  );
}
