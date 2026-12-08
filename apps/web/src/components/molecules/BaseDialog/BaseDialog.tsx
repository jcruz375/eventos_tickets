'use client';

import * as Dialog from '@radix-ui/react-dialog';
import type { ReactElement } from 'react';
import { createBem } from '@/utils/bem';
import styles from './BaseDialog.module.scss';
import type { IBaseDialogProps } from './props';

const bem = createBem(styles, 'base-dialog');

export function BaseDialog({
  isOpen,
  title,
  description,
  onOpenChange,
  children,
}: IBaseDialogProps): ReactElement {
  const overlayClassName: string = bem.element('overlay');
  const contentClassName: string = bem.element('content');
  const headerClassName: string = bem.element('header');
  const titleClassName: string = bem.element('title');
  const descriptionClassName: string = bem.element('description');
  const closeClassName: string = bem.element('close');
  const bodyClassName: string = bem.element('body');

  const descriptionNode: ReactElement | null = description ? (
    <Dialog.Description className={descriptionClassName}>{description}</Dialog.Description>
  ) : null;

  return (
    <Dialog.Root open={isOpen} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className={overlayClassName} />
        <Dialog.Content className={contentClassName}>
          <div className={headerClassName}>
            <div>
              <Dialog.Title className={titleClassName}>{title}</Dialog.Title>
              {descriptionNode}
            </div>
            <Dialog.Close asChild>
              <button type="button" className={closeClassName} aria-label="Fechar">
                ×
              </button>
            </Dialog.Close>
          </div>
          <div className={bodyClassName}>{children}</div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
