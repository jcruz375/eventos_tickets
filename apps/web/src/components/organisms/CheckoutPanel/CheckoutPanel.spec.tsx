import { PaymentMethod, PaymentStatus } from '@eventos/graphql';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { CheckoutPanel } from './CheckoutPanel';

describe('CheckoutPanel', () => {
  const order = {
    id: 'order-1',
    totalCents: 15000,
    expiresAt: new Date(Date.now() + 300_000).toISOString(),
    itemCount: 2,
  };

  it('submits PIX payment and switches to CARD inputs', () => {
    const onSubmit = vi.fn();
    render(
      <CheckoutPanel
        order={order}
        payment={null}
        onSubmitPayment={onSubmit}
        onReservationExpire={vi.fn()}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Confirmar pagamento' }));
    expect(onSubmit).toHaveBeenCalledWith({ method: PaymentMethod.Pix });

    fireEvent.click(screen.getByRole('button', { name: 'Cartão de crédito (simulado)' }));
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar pagamento' }));
    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({ method: PaymentMethod.Card, cardLast4: '4242' }),
    );
  });

  it('shows approved state with wallet CTA', () => {
    const onGoToWallet = vi.fn();
    render(
      <CheckoutPanel
        order={order}
        payment={{
          id: 'pay-1',
          method: PaymentMethod.Pix,
          status: PaymentStatus.Approved,
          amountCents: 15000,
          pixCopyPaste: null,
          pixQrPayload: null,
          cardLast4: null,
          cardBrand: null,
          failureReason: null,
        }}
        onSubmitPayment={vi.fn()}
        onReservationExpire={vi.fn()}
        onGoToWallet={onGoToWallet}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Ir para Meus Ingressos' }));
    expect(onGoToWallet).toHaveBeenCalledTimes(1);
  });
});
