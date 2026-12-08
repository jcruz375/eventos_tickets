'use client';

import * as Select from '@radix-ui/react-select';
import type { ReactElement } from 'react';
import { createBem } from '@/utils/bem';
import styles from './BaseSelect.module.scss';
import type { IBaseSelectProps } from './props';

const bem = createBem(styles, 'base-select');

export function BaseSelect({
  value,
  options,
  placeholder = 'Selecione...',
  ariaLabel,
  isDisabled = false,
  onValueChange,
}: IBaseSelectProps): ReactElement {
  const triggerClassName: string = bem.element('trigger', { disabled: isDisabled });
  const contentClassName: string = bem.element('content');
  const itemClassName: string = bem.element('item');

  const optionItems: ReactElement[] = options.map((option) => (
    <Select.Item key={option.value} value={option.value} className={itemClassName}>
      <Select.ItemText>{option.label}</Select.ItemText>
    </Select.Item>
  ));

  return (
    <Select.Root value={value} onValueChange={onValueChange} disabled={isDisabled}>
      <Select.Trigger className={triggerClassName} aria-label={ariaLabel}>
        <Select.Value placeholder={placeholder} />
        <Select.Icon aria-hidden="true">▾</Select.Icon>
      </Select.Trigger>
      <Select.Portal>
        <Select.Content className={contentClassName} position="popper" sideOffset={4}>
          <Select.Viewport>{optionItems}</Select.Viewport>
        </Select.Content>
      </Select.Portal>
    </Select.Root>
  );
}
