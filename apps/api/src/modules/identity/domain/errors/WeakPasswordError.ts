import { DomainError } from '@/shared/domain/DomainError.js';

export class WeakPasswordError extends DomainError {
  public constructor(minLength: number) {
    super(`A senha deve ter ao menos ${minLength} caracteres.`, 'WEAK_PASSWORD', 400, {
      minLength,
    });
  }
}
