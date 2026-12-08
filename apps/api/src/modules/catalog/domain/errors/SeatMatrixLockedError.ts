import { DomainError } from '@/shared/domain/DomainError.js';

export class SeatMatrixLockedError extends DomainError {
  public constructor(sectorId: string) {
    super(
      'Não é possível regenerar a grade de assentos porque já existem ingressos reservados ou vendidos.',
      'SEAT_MATRIX_LOCKED',
      409,
      { sectorId },
    );
  }
}
