import { DomainError } from '@/shared/domain/DomainError.js';

export class PaymentCannotBeRefundedError extends DomainError {
  public constructor(paymentId: string, status: string) {
    super(
      `Pagamento no estado ${status} não pode ser estornado.`,
      'PAYMENT_CANNOT_BE_REFUNDED',
      409,
      { paymentId, status },
    );
  }
}
