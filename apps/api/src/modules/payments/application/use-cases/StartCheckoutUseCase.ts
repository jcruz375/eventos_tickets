import {
  toPaymentOutput,
  type IPaymentOutput,
  type IStartCheckoutInput,
} from '@/modules/payments/application/dtos/types.js';
import type { IPaymentGateway } from '@/modules/payments/application/ports/IPaymentGateway.js';
import type { IPaymentsTicketingPort } from '@/modules/payments/application/ports/IPaymentsTicketingPort.js';
import { Payment } from '@/modules/payments/domain/entities/Payment.js';
import { OrderAlreadyPaidError } from '@/modules/payments/domain/errors/OrderAlreadyPaidError.js';
import { OrderNotPayableError } from '@/modules/payments/domain/errors/OrderNotPayableError.js';
import type { IPaymentRepository } from '@/modules/payments/domain/repositories/IPaymentRepository.js';
import type { IClock } from '@/shared/application/IClock.js';

export class StartCheckoutUseCase {
  public constructor(
    private readonly paymentRepository: IPaymentRepository,
    private readonly paymentGateway: IPaymentGateway,
    private readonly ticketingPort: IPaymentsTicketingPort,
    private readonly clock: IClock,
  ) {}

  public async execute(input: IStartCheckoutInput): Promise<IPaymentOutput> {
    const order = await this.ticketingPort.getOrderForCheckout(input.orderId, input.buyerId);
    if (!order) {
      throw new OrderNotPayableError(input.orderId, 'pedido não encontrado');
    }
    if (order.status === 'PAID') {
      throw new OrderAlreadyPaidError(order.id);
    }
    if (order.status !== 'RESERVED') {
      throw new OrderNotPayableError(order.id, `status atual é ${order.status}`);
    }

    const now = this.clock.now();
    if (order.expiresAt.getTime() <= now.getTime()) {
      throw new OrderNotPayableError(order.id, 'reserva expirada');
    }

    const existing = await this.paymentRepository.findLatestByOrderId(order.id);
    if (existing && existing.status === 'PENDING' && existing.method === input.method) {
      return toPaymentOutput(existing);
    }
    if (existing && existing.status === 'APPROVED') {
      throw new OrderAlreadyPaidError(order.id);
    }

    const payment = Payment.create({
      orderId: order.id,
      method: input.method,
      amountCents: order.totalCents,
      metadataJson: {
        ...(input.cardHolderName ? { cardHolderName: input.cardHolderName } : {}),
      },
      now,
    });

    const charge = await this.paymentGateway.createCharge({
      paymentId: payment.id,
      orderId: order.id,
      method: input.method,
      amountCents: order.totalCents,
      cardLast4: input.cardLast4 ?? null,
      cardBrand: input.cardBrand ?? null,
      simulateFailure: input.simulateFailure,
    });

    payment.attachExternalCharge(
      charge.externalId,
      {
        ...(charge.pixCopyPaste ? { pixCopyPaste: charge.pixCopyPaste } : {}),
        ...(charge.pixQrPayload ? { pixQrPayload: charge.pixQrPayload } : {}),
        ...(charge.cardLast4 ? { cardLast4: charge.cardLast4 } : {}),
        ...(charge.cardBrand ? { cardBrand: charge.cardBrand } : {}),
      },
      this.clock.now(),
    );

    await this.paymentRepository.save(payment);
    return toPaymentOutput(payment);
  }
}
