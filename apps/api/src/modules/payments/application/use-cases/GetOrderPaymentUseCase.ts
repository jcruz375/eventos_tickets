import {
  toPaymentOutput,
  type IGetOrderPaymentInput,
  type IPaymentOutput,
} from '@/modules/payments/application/dtos/types.js';
import type { IPaymentsTicketingPort } from '@/modules/payments/application/ports/IPaymentsTicketingPort.js';
import type { IPaymentRepository } from '@/modules/payments/domain/repositories/IPaymentRepository.js';

export class GetOrderPaymentUseCase {
  public constructor(
    private readonly paymentRepository: IPaymentRepository,
    private readonly ticketingPort: IPaymentsTicketingPort,
  ) {}

  public async execute(input: IGetOrderPaymentInput): Promise<IPaymentOutput | null> {
    const order = await this.ticketingPort.getOrderForCheckout(input.orderId, input.requesterId);
    if (!order) {
      return null;
    }
    const payment = await this.paymentRepository.findLatestByOrderId(input.orderId);
    return payment ? toPaymentOutput(payment) : null;
  }
}
