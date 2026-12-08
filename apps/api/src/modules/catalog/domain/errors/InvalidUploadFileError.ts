import { DomainError } from '@/shared/domain/DomainError.js';

export class InvalidUploadFileError extends DomainError {
  public constructor(message: string, details?: Record<string, unknown>) {
    super(message, 'INVALID_UPLOAD_FILE', 400, details);
  }
}
