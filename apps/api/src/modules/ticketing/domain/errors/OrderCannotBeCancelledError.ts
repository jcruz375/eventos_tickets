import { DomainError } from '@/shared/domain/DomainError.js';

export class OrderCannotBeCancelledError extends DomainError {
  public constructor(orderId: string, status: string) {
    super('Apenas reservas ativas podem ser canceladas.', 'ORDER_CANNOT_BE_CANCELLED', 409, {
      orderId,
      status,
    });
  }
}
