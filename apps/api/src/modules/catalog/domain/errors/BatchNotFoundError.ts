import { DomainError } from '@/shared/domain/DomainError.js';

export class BatchNotFoundError extends DomainError {
  public constructor(batchId: string) {
    super('Lote não encontrado.', 'BATCH_NOT_FOUND', 404, { batchId });
  }
}
