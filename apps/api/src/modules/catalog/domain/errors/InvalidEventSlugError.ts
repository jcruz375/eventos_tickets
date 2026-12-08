import { DomainError } from '@/shared/domain/DomainError.js';

export class InvalidEventSlugError extends DomainError {
  public constructor(slug: string) {
    super('Slug de evento inválido.', 'INVALID_EVENT_SLUG', 400, { slug });
  }
}
