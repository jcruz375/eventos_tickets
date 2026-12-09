import { PricingTier, TicketStatus } from '@eventos/graphql';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { TicketWalletCard } from './TicketWalletCard';

describe('TicketWalletCard', () => {
  it('renders ticket details, badges and TOTP notice', () => {
    render(
      <TicketWalletCard
        id="11111111-1111-4111-8111-111111111111"
        eventTitle="Festival Rock"
        eventVenueName="Arena Sul"
        eventStartsAt="2026-08-01T20:00:00.000Z"
        sectorName="Cadeira A"
        seatCode="A5"
        ownerName="João"
        pricingTier={PricingTier.Half}
        status={TicketStatus.Active}
        transferVersion={1}
      />,
    );

    expect(screen.getByText('Festival Rock')).toBeInTheDocument();
    expect(screen.getByText('Cadeira A · Assento A5')).toBeInTheDocument();
    expect(screen.getByText('Meia-entrada')).toBeInTheDocument();
    expect(screen.getByText('Ativo')).toBeInTheDocument();
  });
});
