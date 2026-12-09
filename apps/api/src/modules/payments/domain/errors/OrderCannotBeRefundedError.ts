import { DomainError } from '@/shared/domain/DomainError.js';

export class OrderCannotBeRefundedError extends DomainError {
  public constructor(orderId: string, reason: string) {
    super(`Pedido não pode ser estornado: ${reason}`, 'ORDER_CANNOT_BE_REFUNDED', 409, {
      orderId,
      reason,
    });
  }
}
