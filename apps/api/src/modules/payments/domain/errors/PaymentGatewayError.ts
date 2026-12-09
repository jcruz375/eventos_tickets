import { DomainError } from '@/shared/domain/DomainError.js';

export class PaymentGatewayError extends DomainError {
  public constructor(message: string) {
    super(message, 'PAYMENT_GATEWAY_ERROR', 502);
  }
}
