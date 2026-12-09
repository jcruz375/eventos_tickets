import { describe, expect, it } from 'vitest';
import { Payment } from '@/modules/payments/domain/entities/Payment.js';
import { PaymentCannotBeRefundedError } from '@/modules/payments/domain/errors/PaymentCannotBeRefundedError.js';

describe('Payment entity', () => {
  const now = new Date('2026-06-01T12:00:00.000Z');

  it('creates PENDING payment, attaches external charge and approves', () => {
    const payment = Payment.create({
      orderId: 'order-1',
      method: 'PIX',
      amountCents: 15000,
      now,
    });

    expect(payment.status).toBe('PENDING');
    payment.attachExternalCharge('gw_123', { pixCopyPaste: '000201...' }, now);
    expect(payment.externalId).toBe('gw_123');
    expect(payment.metadataJson.pixCopyPaste).toBe('000201...');

    payment.approve(new Date('2026-06-01T12:00:05.000Z'));
    expect(payment.status).toBe('APPROVED');
  });

  it('records payment.failed domain event when failing a PENDING payment', () => {
    const payment = Payment.create({
      orderId: 'order-2',
      method: 'CARD',
      amountCents: 20000,
      now,
    });

    payment.fail('Cartão recusado pelo emissor', now);
    expect(payment.status).toBe('FAILED');
    expect(payment.failureReason).toBe('Cartão recusado pelo emissor');

    const events = payment.pullDomainEvents();
    expect(events).toHaveLength(1);
    expect(events[0]?.eventType).toBe('payment.failed');
  });

  it('only allows refund when status is APPROVED', () => {
    const payment = Payment.create({
      orderId: 'order-3',
      method: 'PIX',
      amountCents: 10000,
      now,
    });

    expect(() => payment.refund(now)).toThrow(PaymentCannotBeRefundedError);

    payment.approve(now);
    payment.refund(now, 'Solicitação do organizador');
    expect(payment.status).toBe('REFUNDED');
    expect(payment.metadataJson.refundReason).toBe('Solicitação do organizador');
  });
});
