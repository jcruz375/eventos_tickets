import { DomainError } from '@/shared/domain/DomainError.js';

export class InvalidSectorConfigError extends DomainError {
  public constructor(message: string, details?: Record<string, unknown>) {
    super(message, 'INVALID_SECTOR_CONFIG', 400, details);
  }
}
