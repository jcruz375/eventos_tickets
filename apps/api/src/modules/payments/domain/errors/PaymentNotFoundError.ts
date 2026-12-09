import { DomainError } from '@/shared/domain/DomainError.js';

export class PaymentNotFoundError extends DomainError {
  public constructor(identifier: string) {
    super('Pagamento não encontrado.', 'PAYMENT_NOT_FOUND', 404, { identifier });
  }
}
