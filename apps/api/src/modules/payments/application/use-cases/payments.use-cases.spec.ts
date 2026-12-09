import { describe, expect, it } from 'vitest';
import { FakePaymentGateway } from '@/modules/payments/application/testing/FakePaymentGateway.js';
import { InMemoryPaymentRepository } from '@/modules/payments/application/testing/InMemoryPaymentRepository.js';
import { CancelAndRefundOrderUseCase } from '@/modules/payments/application/use-cases/CancelAndRefundOrderUseCase.js';
import { ProcessPaymentWebhookUseCase } from '@/modules/payments/application/use-cases/ProcessPaymentWebhookUseCase.js';
import { StartCheckoutUseCase } from '@/modules/payments/application/use-cases/StartCheckoutUseCase.js';
import { OrderNotPayableError } from '@/modules/payments/domain/errors/OrderNotPayableError.js';
import { makeTicketingHarness } from '@/modules/ticketing/application/testing/makeTicketingHarness.js';
import { InMemoryOutboxRepository } from '@/shared/application/testing/InMemoryOutboxRepository.js';
import { DomainError } from '@/shared/domain/DomainError.js';

describe('Payments use cases (checkout, issuance, SOLD_OUT & refund)', () => {
  it('completes PIX checkout, issues encrypted TOTP tickets once on 3x webhook, closes SOLD_OUT batch and refunds immediately', async () => {
    const h = makeTicketingHarness();
    const buyer = h.seedBuyer('buyer-1', 'João Comprador', 'cpf-hash-1');
    h.seedBuyer('buyer-2', 'Maria Compradora', 'cpf-hash-2');
    const seeded = await h.seedPublishedEvent();

    const paymentRepository = new InMemoryPaymentRepository();
    const paymentGateway = new FakePaymentGateway();
    const outboxRepository = new InMemoryOutboxRepository();

    const startCheckout = new StartCheckoutUseCase(
      paymentRepository,
      paymentGateway,
      h.ticketingModule.facade,
      h.clock,
    );
    const processWebhook = new ProcessPaymentWebhookUseCase(
      paymentRepository,
      h.ticketingModule.facade,
      outboxRepository,
      h.unitOfWork,
      h.clock,
    );
    const cancelAndRefund = new CancelAndRefundOrderUseCase(
      paymentRepository,
      paymentGateway,
      h.ticketingModule.facade,
      h.unitOfWork,
      h.clock,
    );

    // Reserve 2 seats (batch1 capacity = 2)
    const order = await h.reserveSeats.execute({
      eventId: seeded.event.id,
      buyerId: buyer.id,
      items: [
        { sectorId: seeded.seatedSector.id, seatId: seeded.seats[0]!.id, pricingTier: 'FULL' },
        { sectorId: seeded.seatedSector.id, seatId: seeded.seats[1]!.id, pricingTier: 'HALF' },
      ],
    });

    const payment = await startCheckout.execute({
      orderId: order.id,
      buyerId: buyer.id,
      method: 'PIX',
    });
    expect(payment.status).toBe('PENDING');
    expect(payment.pixCopyPaste).toContain(payment.externalId!);

    // 3x webhook idempotency
    const w1 = await processWebhook.execute({
      externalId: payment.externalId!,
      status: 'APPROVED',
    });
    const w2 = await processWebhook.execute({
      externalId: payment.externalId!,
      status: 'APPROVED',
    });
    const w3 = await processWebhook.execute({
      externalId: payment.externalId!,
      status: 'APPROVED',
    });

    expect(w1.idempotentReplay).toBe(false);
    expect(w1.issuedTicketCount).toBe(2);
    expect(w2.idempotentReplay).toBe(true);
    expect(w3.idempotentReplay).toBe(true);

    const tickets = h.ticketRepository.listAll();
    expect(tickets).toHaveLength(2);
    expect(tickets[0]?.status).toBe('ACTIVE');
    expect(tickets[0]?.transferVersion).toBe(1);
    expect(h.totpSecretProtector.decrypt(tickets[0]!.totpSecretEncrypted)).toBeTruthy();

    const batch1AfterSale = await h.batchRepository.findById(seeded.seatedBatch1.id);
    expect(batch1AfterSale?.soldCount).toBe(2);
    expect(batch1AfterSale?.reservedCount).toBe(0);
    expect(batch1AfterSale?.status).toBe('SOLD_OUT');

    expect(h.outboxRepository.records.some((r) => r.eventType === 'ticket.issued')).toBe(true);

    // Non-owner cannot refund
    await expect(
      cancelAndRefund.execute({
        orderId: order.id,
        organizerId: 'other-organizer',
        reason: 'Tentativa indevida',
      }),
    ).rejects.toBeInstanceOf(DomainError);

    // Organizer refunds order -> tickets cancelled, batch reopened, seats available immediately
    const refundedOrder = await cancelAndRefund.execute({
      orderId: order.id,
      organizerId: seeded.event.organizerId,
      reason: 'Estorno solicitado',
    });
    expect(refundedOrder.status).toBe('REFUNDED');
    expect(h.ticketRepository.listAll().every((t) => t.status === 'CANCELLED')).toBe(true);

    const batch1AfterRefund = await h.batchRepository.findById(seeded.seatedBatch1.id);
    expect(batch1AfterRefund?.soldCount).toBe(0);
    expect(batch1AfterRefund?.status).toBe('ACTIVE');

    // Another buyer can immediately reserve the released seat
    const nextOrder = await h.reserveSeats.execute({
      eventId: seeded.event.id,
      buyerId: 'buyer-2',
      items: [
        { sectorId: seeded.seatedSector.id, seatId: seeded.seats[0]!.id, pricingTier: 'FULL' },
      ],
    });
    expect(nextOrder.status).toBe('RESERVED');
  });

  it('blocks checkout on expired reservation and keeps reservation on FAILED payment', async () => {
    const h = makeTicketingHarness();
    const buyer = h.seedBuyer('buyer-3', 'Carlos');
    const seeded = await h.seedPublishedEvent();

    const paymentRepository = new InMemoryPaymentRepository();
    const paymentGateway = new FakePaymentGateway();
    const outboxRepository = new InMemoryOutboxRepository();

    const startCheckout = new StartCheckoutUseCase(
      paymentRepository,
      paymentGateway,
      h.ticketingModule.facade,
      h.clock,
    );
    const processWebhook = new ProcessPaymentWebhookUseCase(
      paymentRepository,
      h.ticketingModule.facade,
      outboxRepository,
      h.unitOfWork,
      h.clock,
    );

    const order = await h.reserveSeats.execute({
      eventId: seeded.event.id,
      buyerId: buyer.id,
      items: [{ sectorId: seeded.gaSector.id, pricingTier: 'FULL' }],
    });

    const failedAttempt = await startCheckout.execute({
      orderId: order.id,
      buyerId: buyer.id,
      method: 'CARD',
      cardLast4: '0000',
      simulateFailure: true,
    });
    await processWebhook.execute({
      externalId: failedAttempt.externalId!,
      status: 'FAILED',
      failureReason: 'Recusado',
    });

    const orderAfterFail = await h.orderRepository.findById(order.id);
    expect(orderAfterFail?.status).toBe('RESERVED');

    // Advance past expiration -> checkout blocked
    h.clock.advanceSeconds(601);
    await expect(
      startCheckout.execute({
        orderId: order.id,
        buyerId: buyer.id,
        method: 'PIX',
      }),
    ).rejects.toBeInstanceOf(OrderNotPayableError);
  });
});
