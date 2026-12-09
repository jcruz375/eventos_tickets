import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { CheckoutWorkspace } from './CheckoutWorkspace';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn() }),
}));

vi.mock('@/hooks/queries/useCheckoutQueries', () => ({
  useOrderByIdQuery: () => ({
    isLoading: false,
    isError: false,
    data: {
      order: {
        id: 'order-1',
        totalCents: 10000,
        expiresAt: new Date(Date.now() + 300_000).toISOString(),
        items: [{ id: 'item-1' }],
      },
    },
    refetch: vi.fn(),
  }),
  useOrderPaymentQuery: () => ({
    data: { orderPayment: null },
    refetch: vi.fn(),
  }),
  useStartCheckoutMutation: () => ({
    isPending: false,
    mutate: vi.fn(),
  }),
}));

describe('CheckoutWorkspace', () => {
  it('renders CheckoutPanel with order summary', () => {
    render(<CheckoutWorkspace orderId="order-1" />);
    expect(screen.getByText('Finalizar compra')).toBeInTheDocument();
    expect(screen.getByText('1 ingresso(s)')).toBeInTheDocument();
  });
});
