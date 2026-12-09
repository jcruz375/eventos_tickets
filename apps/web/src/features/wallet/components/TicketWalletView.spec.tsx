import { PricingTier, TicketStatus } from '@eventos/graphql';
import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { TicketWalletView } from './TicketWalletView';

vi.mock('@/stores/session', () => ({
  useSessionStore: (
    selector: (s: { IS_AUTHENTICATED: boolean; IS_HYDRATED: boolean }) => unknown,
  ) => selector({ IS_AUTHENTICATED: true, IS_HYDRATED: true }),
}));

vi.mock('@/hooks/queries/useCheckoutQueries', () => ({
  useMyTicketsQuery: () => ({
    isLoading: false,
    isError: false,
    data: {
      myTickets: [
        {
          id: 'ticket-1',
          eventTitle: 'Show Teste',
          eventVenueName: 'Arena',
          eventStartsAt: '2026-08-01T20:00:00.000Z',
          sectorName: 'Pista',
          seatCode: null,
          ownerName: 'João',
          pricingTier: PricingTier.Full,
          status: TicketStatus.Active,
          transferVersion: 1,
        },
      ],
    },
  }),
}));

describe('TicketWalletView', () => {
  it('renders buyer tickets', () => {
    render(<TicketWalletView />);
    expect(screen.getByText('Meus Ingressos')).toBeInTheDocument();
    expect(screen.getByText('Show Teste')).toBeInTheDocument();
  });
});
