import type { ICachedWalletTicket } from '@/lib/wallet/offlineWalletStorage';

export interface ITicketWalletCardProps {
  ticket: ICachedWalletTicket;
  nowMs?: number;
  onPressTransfer?: (ticketId: string) => void;
}
