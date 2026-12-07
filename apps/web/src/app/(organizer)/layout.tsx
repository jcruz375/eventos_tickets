import type { ReactElement, ReactNode } from 'react';

export interface IOrganizerLayoutProps {
  children: ReactNode;
}

export default function OrganizerLayout({ children }: IOrganizerLayoutProps): ReactElement {
  return <main>{children}</main>;
}
