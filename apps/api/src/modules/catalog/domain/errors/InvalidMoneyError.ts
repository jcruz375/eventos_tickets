import { DomainError } from '@/shared/domain/DomainError.js';

export class InvalidMoneyError extends DomainError {
  public constructor(message: string) {
    super(message, 'INVALID_MONEY', 400);
  }
}
