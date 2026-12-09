import { DomainError } from '@/shared/domain/DomainError.js';

export class InvalidWebhookSignatureError extends DomainError {
  public constructor() {
    super('Assinatura HMAC do webhook inválida.', 'INVALID_WEBHOOK_SIGNATURE', 401);
  }
}
