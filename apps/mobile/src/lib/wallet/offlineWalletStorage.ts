import * as SecureStore from 'expo-secure-store';

const WALLET_CACHE_KEY = 'eventos_offline_wallet_tickets_v1';

export interface ICachedWalletTicket {
  id: string;
  eventId: string;
  eventTitle: string;
  eventVenueName: string;
  eventStartsAt: string;
  sectorId: string;
  sectorName: string;
  seatCode: string | null;
  ownerName: string;
  pricingTier: 'FULL' | 'HALF';
  status: 'ACTIVE' | 'CHECKED_IN' | 'CANCELLED' | 'CONFLICT_FLAGGED';
  transferVersion: number;
  totpSecret: string | null;
  transferCutoffHours?: number | null;
}

export async function saveWalletTickets(tickets: readonly ICachedWalletTicket[]): Promise<void> {
  await SecureStore.setItemAsync(WALLET_CACHE_KEY, JSON.stringify(tickets));
}

export async function loadWalletTickets(): Promise<ICachedWalletTicket[]> {
  const raw = await SecureStore.getItemAsync(WALLET_CACHE_KEY);
  if (!raw) {
    return [];
  }
  try {
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as ICachedWalletTicket[]) : [];
  } catch {
    return [];
  }
}

export async function removeWalletTicket(ticketId: string): Promise<void> {
  const current = await loadWalletTickets();
  const next = current.filter((ticket) => ticket.id !== ticketId);
  await saveWalletTickets(next);
}

export async function clearWalletTickets(): Promise<void> {
  await SecureStore.deleteItemAsync(WALLET_CACHE_KEY);
}
