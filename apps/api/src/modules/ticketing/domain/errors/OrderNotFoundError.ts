import { DomainError } from '@/shared/domain/DomainError.js';

export class OrderNotFoundError extends DomainError {
  public constructor(orderId: string) {
    super('Pedido de reserva não encontrado.', 'ORDER_NOT_FOUND', 404, { orderId });
  }
}
