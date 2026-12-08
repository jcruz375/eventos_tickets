import { DomainError } from '@/shared/domain/DomainError.js';

export class BatchSortOrderConflictError extends DomainError {
  public constructor(sortOrder: number) {
    super(
      'Já existe um lote com esta ordem de exibição neste setor.',
      'BATCH_SORT_ORDER_CONFLICT',
      409,
      { sortOrder },
    );
  }
}
