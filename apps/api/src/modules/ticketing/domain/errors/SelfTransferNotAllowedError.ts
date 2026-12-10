import { DomainError } from '@/shared/domain/DomainError.js';

export class SelfTransferNotAllowedError extends DomainError {
  public constructor() {
    super('Não é possível transferir um ingresso para si mesmo.', 'SELF_TRANSFER_NOT_ALLOWED', 400);
  }
}
