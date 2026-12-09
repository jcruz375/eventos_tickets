import { OrderStatus, PaymentMethod, PaymentStatus } from '@eventos/graphql';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { OrganizerOrdersTable } from './OrganizerOrdersTable';

describe('OrganizerOrdersTable', () => {
  it('renders orders and triggers refund only for PAID orders', () => {
    const onRequestRefund = vi.fn();
    render(
      <OrganizerOrdersTable
        orders={[
          {
            id: 'order-paid',
            buyerName: 'Maria',
            buyerCpfMasked: '***.456.789-**',
            status: OrderStatus.Paid,
            totalCents: 15000,
            itemCount: 1,
            paymentMethod: PaymentMethod.Pix,
            paymentStatus: PaymentStatus.Approved,
            createdAt: '2026-06-01T12:00:00.000Z',
          },
          {
            id: 'order-refunded',
            buyerName: 'João',
            buyerCpfMasked: '***.111.222-**',
            status: OrderStatus.Refunded,
            totalCents: 15000,
            itemCount: 1,
            paymentMethod: PaymentMethod.Pix,
            paymentStatus: PaymentStatus.Refunded,
            createdAt: '2026-06-01T11:00:00.000Z',
          },
        ]}
        onRequestRefund={onRequestRefund}
      />,
    );

    const refundButtons = screen.getAllByRole('button', { name: 'Estornar pedido' });
    expect(refundButtons).toHaveLength(1);
    fireEvent.click(refundButtons[0]!);
    expect(onRequestRefund).toHaveBeenCalledWith('order-paid');
  });
});
