import type { EventStatus } from '@eventos/graphql';

export interface IEventCardProps {
  title: string;
  slug: string;
  venueName: string;
  startsAt: string;
  status: EventStatus;
  coverImageUrl?: string | null;
  minPriceCents?: number | null;
}
