import { DomainError } from '@/shared/domain/DomainError.js';

export class EventNotFoundError extends DomainError {
  public constructor(identifier: string) {
    super('Evento não encontrado.', 'EVENT_NOT_FOUND', 404, { identifier });
  }
}
