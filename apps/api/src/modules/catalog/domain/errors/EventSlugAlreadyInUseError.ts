import { DomainError } from '@/shared/domain/DomainError.js';

export class EventSlugAlreadyInUseError extends DomainError {
  public constructor(slug: string) {
    super('Já existe um evento cadastrado com este slug.', 'EVENT_SLUG_ALREADY_IN_USE', 409, {
      slug,
    });
  }
}
