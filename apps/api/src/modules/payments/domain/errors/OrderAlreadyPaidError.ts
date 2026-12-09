import { DomainError } from '@/shared/domain/DomainError.js';

export class OrderAlreadyPaidError extends DomainError {
  public constructor(orderId: string) {
    super('Este pedido já foi pago.', 'ORDER_ALREADY_PAID', 409, { orderId });
  }
}
