import type { ReactNode } from 'react';

export interface IFormFieldProps {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  isRequired?: boolean;
  children: ReactNode;
}
