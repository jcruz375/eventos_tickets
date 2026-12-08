import type { ReactElement, ReactNode } from 'react';
import { SessionHeader } from '@/features/auth/components/SessionHeader';

export interface IBuyerLayoutProps {
  children: ReactNode;
}

export default function BuyerLayout({ children }: IBuyerLayoutProps): ReactElement {
  return (
    <>
      <SessionHeader />
      <main>{children}</main>
    </>
  );
}
