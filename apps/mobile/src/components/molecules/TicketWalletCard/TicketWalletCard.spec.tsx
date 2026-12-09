import React from 'react';
import { render } from '@testing-library/react-native';
import { TicketWalletCard } from './TicketWalletCard';
import type { ICachedWalletTicket } from '@/lib/wallet/offlineWalletStorage';

const TICKET: ICachedWalletTicket = {
  id: 'ticket-offline-1',
  eventId: 'event-1',
  eventTitle: 'Show Offline',
  eventVenueName: 'Estádio',
  eventStartsAt: '2026-12-20T20:00:00.000Z',
  sectorId: 'sector-1',
  sectorName: 'Pista VIP',
  seatCode: 'A1',
  ownerName: 'Alice',
  pricingTier: 'HALF',
  status: 'ACTIVE',
  transferVersion: 1,
  totpSecret: 'OFFLINE_SECRET_KEY',
};

describe('TicketWalletCard', () => {
  it('renders offline QR code and 8-digit TOTP without network', () => {
    const { getByTestId, getByText } = render(
      <TicketWalletCard ticket={TICKET} nowMs={1_700_000_010_000} />,
    );

    expect(getByText('Show Offline')).toBeTruthy();
    expect(getByText('Pista VIP')).toBeTruthy();
    expect(getByText('Assento A1')).toBeTruthy();
    expect(getByText('Meia-entrada')).toBeTruthy();
    expect(getByTestId('ticket-qr-ticket-offline-1')).toBeTruthy();
    expect(getByTestId('ticket-totp-ticket-offline-1')).toBeTruthy();
  });
});
