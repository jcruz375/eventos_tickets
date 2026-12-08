import { DomainError } from '@/shared/domain/DomainError.js';

export class BatchCapacityExceededError extends DomainError {
  public constructor(sectorCapacity: number, requestedTotal: number) {
    super(
      'A soma das capacidades dos lotes excede a capacidade do setor.',
      'BATCH_CAPACITY_EXCEEDED',
      422,
      { sectorCapacity, requestedTotal },
    );
  }
}
