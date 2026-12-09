import { OrderStatus, PaymentMethod, PaymentStatus } from '@eventos/graphql';
import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { OrganizerOrdersPanel } from './OrganizerOrdersPanel';

vi.mock('@/hooks/queries/useCheckoutQueries', () => ({
  useEventOrdersQuery: () => ({
    isLoading: false,
    isError: false,
    data: {
      eventOrders: [
        {
          id: 'order-1',
          buyerName: 'Maria',
          buyerCpfMasked: '***.456.789-**',
          status: OrderStatus.Paid,
          totalCents: 15000,
          createdAt: '2026-06-01T12:00:00.000Z',
          items: [{ id: 'item-1' }],
          payment: {
            method: PaymentMethod.Pix,
            status: PaymentStatus.Approved,
          },
        },
      ],
    },
  }),
  useCancelAndRefundOrderMutation: () => ({
    isPending: false,
    mutate: vi.fn(),
  }),
}));

describe('OrganizerOrdersPanel', () => {
  it('renders event orders table', () => {
    render(<OrganizerOrdersPanel eventId="event-1" />);
    expect(screen.getByText('Maria')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Estornar pedido' })).toBeInTheDocument();
  });
});
