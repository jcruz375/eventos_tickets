import type { PricingTier, TicketStatus } from '@eventos/graphql';

export interface ITicketWalletCardProps {
  id: string;
  eventTitle: string;
  eventVenueName: string;
  eventStartsAt: string;
  sectorName: string;
  seatCode: string | null;
  ownerName: string;
  pricingTier: PricingTier;
  status: TicketStatus;
  transferVersion: number;
}
