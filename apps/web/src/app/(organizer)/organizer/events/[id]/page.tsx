import type { ReactElement } from 'react';
import { OrganizerEventWorkspace } from '@/features/organizer/components/OrganizerEventWorkspace';

export interface IOrganizerEventDetailPageProps {
  params: Promise<{ id: string }>;
}

export default async function OrganizerEventDetailPage({
  params,
}: IOrganizerEventDetailPageProps): Promise<ReactElement> {
  const { id } = await params;
  return <OrganizerEventWorkspace eventId={id} />;
}
