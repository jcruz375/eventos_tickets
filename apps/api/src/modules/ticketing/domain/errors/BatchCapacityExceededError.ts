import { DomainError } from '@/shared/domain/DomainError.js';

export class BatchCapacityExceededError extends DomainError {
  public constructor(sectorId: string) {
    super(
      'Não há lotes disponíveis com capacidade suficiente neste setor.',
      'BATCH_CAPACITY_EXCEEDED',
      409,
      { sectorId },
    );
  }
}
