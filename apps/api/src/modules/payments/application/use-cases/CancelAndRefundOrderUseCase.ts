import type { ICancelAndRefundOrderInput } from '@/modules/payments/application/dtos/types.js';
import type { IPaymentGateway } from '@/modules/payments/application/ports/IPaymentGateway.js';
import type { IPaymentsTicketingPort } from '@/modules/payments/application/ports/IPaymentsTicketingPort.js';
import { OrderCannotBeRefundedError } from '@/modules/payments/domain/errors/OrderCannotBeRefundedError.js';
import { PaymentCannotBeRefundedError } from '@/modules/payments/domain/errors/PaymentCannotBeRefundedError.js';
import type { IPaymentRepository } from '@/modules/payments/domain/repositories/IPaymentRepository.js';
import type { IOrderOutput } from '@/modules/ticketing/application/dtos/types.js';
import type { IClock } from '@/shared/application/IClock.js';
import type { IUnitOfWork } from '@/shared/application/IUnitOfWork.js';

export class CancelAndRefundOrderUseCase {
  public constructor(
    private readonly paymentRepository: IPaymentRepository,
    private readonly paymentGateway: IPaymentGateway,
    private readonly ticketingPort: IPaymentsTicketingPort,
    private readonly unitOfWork: IUnitOfWork,
    private readonly clock: IClock,
  ) {}

  public async execute(input: ICancelAndRefundOrderInput): Promise<IOrderOutput> {
    const validation = await this.ticketingPort.validateOrderForRefund({
      orderId: input.orderId,
      organizerId: input.organizerId,
    });

    const latestPayment = await this.paymentRepository.findLatestByOrderId(input.orderId);
    if (!latestPayment || !latestPayment.externalId) {
      throw new OrderCannotBeRefundedError(input.orderId, 'pagamento aprovado não encontrado');
    }
    if (latestPayment.status !== 'APPROVED') {
      throw new PaymentCannotBeRefundedError(latestPayment.id, latestPayment.status);
    }

    await this.paymentGateway.refundCharge({
      externalId: latestPayment.externalId,
      amountCents: validation.totalCents,
      reason: input.reason ?? null,
    });

    const now = this.clock.now();
    const result = await this.unitOfWork.run(async (tx) => {
      const lockedPayment = await this.paymentRepository.findApprovedByOrderIdForUpdate(
        input.orderId,
        tx,
      );
      if (!lockedPayment) {
        throw new OrderCannotBeRefundedError(input.orderId, 'pagamento já estornado');
      }

      lockedPayment.refund(now, input.reason);
      await this.paymentRepository.update(lockedPayment, tx);

      return this.ticketingPort.executePaidOrderRefund(
        {
          orderId: input.orderId,
          organizerId: input.organizerId,
          reason: input.reason ?? null,
          now,
        },
        tx,
      );
    });

    if (result.seatIds.length > 0) {
      await this.ticketingPort.releaseSeatLocks(result.seatIds, result.order.id);
    }

    return result.order;
  }
}
