import { PricingTier } from '@eventos/graphql';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ReservationSummaryPanel } from './ReservationSummaryPanel';

describe('ReservationSummaryPanel', () => {
  it('toggles pricing tier and triggers reserve action', () => {
    const onChangePricingTier = vi.fn();
    const onReserve = vi.fn();

    render(
      <ReservationSummaryPanel
        selectedItems={[
          {
            clientKey: 'seat:s1',
            sectorId: 'sec-1',
            sectorName: 'Cadeira A',
            seatId: 's1',
            seatCode: 'A1',
            pricingTier: PricingTier.Full,
            unitFullPriceCents: 10000,
          },
        ]}
        activeReservation={null}
        maxTicketsPerCpf={4}
        isAuthenticated={true}
        onChangePricingTier={onChangePricingTier}
        onRemoveItem={vi.fn()}
        onClearSelection={vi.fn()}
        onReserve={onReserve}
        onCancelReservation={vi.fn()}
        onReservationExpire={vi.fn()}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Meia-entrada' }));
    expect(onChangePricingTier).toHaveBeenCalledWith('seat:s1', PricingTier.Half);

    fireEvent.click(screen.getByRole('button', { name: 'Reservar por 10 minutos' }));
    expect(onReserve).toHaveBeenCalledTimes(1);
  });

  it('renders active reservation countdown and triggers cancellation', () => {
    const onCancelReservation = vi.fn();

    render(
      <ReservationSummaryPanel
        selectedItems={[]}
        activeReservation={{
          id: 'order-123',
          expiresAt: new Date(Date.now() + 300_000).toISOString(),
          totalCents: 10000,
          items: [
            {
              id: 'item-1',
              sectorName: 'Pista',
              seatCode: null,
              pricingTier: PricingTier.Full,
              unitPriceCents: 10000,
            },
          ],
        }}
        maxTicketsPerCpf={4}
        isAuthenticated={true}
        onChangePricingTier={vi.fn()}
        onRemoveItem={vi.fn()}
        onClearSelection={vi.fn()}
        onReserve={vi.fn()}
        onCancelReservation={onCancelReservation}
        onReservationExpire={vi.fn()}
      />,
    );

    expect(screen.getByText('Reserva ativa')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Cancelar reserva' }));
    expect(onCancelReservation).toHaveBeenCalledWith('order-123');
  });
});
