import { DomainError } from '@/shared/domain/DomainError.js';

export class UserNotFoundError extends DomainError {
  public constructor() {
    super('Usu�rio n�o encontrado.', 'USER_NOT_FOUND', 404);
  }
}
