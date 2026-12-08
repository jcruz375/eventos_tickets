import type { ReactNode } from 'react';

export interface IBaseDialogProps {
  isOpen: boolean;
  title: string;
  description?: string;
  onOpenChange: (isOpen: boolean) => void;
  children: ReactNode;
}
