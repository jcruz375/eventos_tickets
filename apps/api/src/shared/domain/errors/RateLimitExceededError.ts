import { DomainError } from '@/shared/domain/DomainError.js';

export class RateLimitExceededError extends DomainError {
  public constructor(retryAfterSeconds: number) {
    super(
      'Muitas requisições em sequência. Aguarde alguns instantes e tente novamente.',
      'RATE_LIMIT_EXCEEDED',
      429,
      { retryAfterSeconds },
    );
  }
}
