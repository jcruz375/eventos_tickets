import type { ReactElement, ReactNode } from 'react';

export interface IBuyerLayoutProps {
  children: ReactNode;
}

export default function BuyerLayout({ children }: IBuyerLayoutProps): ReactElement {
  return <main>{children}</main>;
}
