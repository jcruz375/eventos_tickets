import { DomainError } from '@/shared/domain/DomainError.js';

export class CheckinForbiddenError extends DomainError {
  public constructor(message: string = 'Sem permissão para operar a portaria deste evento.') {
    super(message, 'FORBIDDEN', 403);
  }
}
