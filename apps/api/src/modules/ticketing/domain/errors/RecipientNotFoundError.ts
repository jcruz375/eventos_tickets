import { DomainError } from '@/shared/domain/DomainError.js';

export class RecipientNotFoundError extends DomainError {
  public constructor() {
    super('Destinatário não encontrado na plataforma.', 'RECIPIENT_NOT_FOUND', 404);
  }
}
