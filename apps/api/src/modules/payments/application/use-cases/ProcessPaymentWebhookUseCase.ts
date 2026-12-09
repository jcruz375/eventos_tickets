import type {
  IProcessPaymentWebhookInput,
  IProcessPaymentWebhookOutput,
} from '@/modules/payments/application/dtos/types.js';
import type { IPaymentsTicketingPort } from '@/modules/payments/application/ports/IPaymentsTicketingPort.js';
import { PaymentNotFoundError } from '@/modules/payments/domain/errors/PaymentNotFoundError.js';
import type { IPaymentRepository } from '@/modules/payments/domain/repositories/IPaymentRepository.js';
import type { IClock } from '@/shared/application/IClock.js';
import type { IOutboxRepository } from '@/shared/application/IOutboxRepository.js';
import type { IUnitOfWork } from '@/shared/application/IUnitOfWork.js';

export class ProcessPaymentWebhookUseCase {
  public constructor(
    private readonly paymentRepository: IPaymentRepository,
    private readonly ticketingPort: IPaymentsTicketingPort,
    private readonly outboxRepository: IOutboxRepository,
    private readonly unitOfWork: IUnitOfWork,
    private readonly clock: IClock,
  ) {}

  public async execute(input: IProcessPaymentWebhookInput): Promise<IProcessPaymentWebhookOutput> {
    const now = input.occurredAt ?? this.clock.now();

    let releaseSeatIds: string[] = [];
    let releaseBuyerId: string | null = null;

    const result = await this.unitOfWork.run(async (tx) => {
      const payment = await this.paymentRepository.findByExternalIdForUpdate(input.externalId, tx);
      if (!payment) {
        throw new PaymentNotFoundError(input.externalId);
      }

      if (payment.status !== 'PENDING') {
        return {
          paymentId: payment.id,
          orderId: payment.orderId,
          status: payment.status,
          idempotentReplay: true,
          issuedTicketCount: 0,
        };
      }

      if (input.status === 'APPROVED') {
        payment.approve(now);
        await this.paymentRepository.update(payment, tx);

        const issued = await this.ticketingPort.confirmOrderPaymentAndIssueTickets(
          {
            orderId: payment.orderId,
            paymentId: payment.id,
            now,
          },
          tx,
        );

        releaseSeatIds = issued.seatIds;
        releaseBuyerId = issued.buyerId;

        return {
          paymentId: payment.id,
          orderId: payment.orderId,
          status: payment.status,
          idempotentReplay: false,
          issuedTicketCount: issued.issuedTicketCount,
        };
      }

      payment.fail(input.failureReason ?? 'Pagamento recusado.', now);
      await this.paymentRepository.update(payment, tx);
      await this.outboxRepository.save(payment.pullDomainEvents(), tx);

      return {
        paymentId: payment.id,
        orderId: payment.orderId,
        status: payment.status,
        idempotentReplay: false,
        issuedTicketCount: 0,
      };
    });

    if (releaseSeatIds.length > 0 && releaseBuyerId) {
      await this.ticketingPort.releaseSeatLocks(releaseSeatIds, result.orderId);
    }

    return result;
  }
}
