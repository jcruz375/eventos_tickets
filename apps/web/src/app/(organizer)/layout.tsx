import { UserRole } from '@eventos/graphql';
import type { ReactElement, ReactNode } from 'react';
import { RoleGuard } from '@/features/auth/components/RoleGuard';
import { SessionHeader } from '@/features/auth/components/SessionHeader';

export interface IOrganizerLayoutProps {
  children: ReactNode;
}

export default function OrganizerLayout({ children }: IOrganizerLayoutProps): ReactElement {
  return (
    <>
      <SessionHeader />
      <RoleGuard allowedRoles={[UserRole.Organizer]}>
        <main>{children}</main>
      </RoleGuard>
    </>
  );
}
