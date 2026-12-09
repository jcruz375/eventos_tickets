import { DomainError } from '@/shared/domain/DomainError.js';

export class OrderNotPayableError extends DomainError {
  public constructor(orderId: string, reason: string) {
    super(`Pedido não pode ser pago: ${reason}`, 'ORDER_NOT_PAYABLE', 409, { orderId, reason });
  }
}
