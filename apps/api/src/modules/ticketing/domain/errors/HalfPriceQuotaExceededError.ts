import { DomainError } from '@/shared/domain/DomainError.js';

export class HalfPriceQuotaExceededError extends DomainError {
  public constructor(sectorId: string, availableQuota: number) {
    super(
      'Cota de meia-entrada (40%) esgotada para este setor.',
      'HALF_PRICE_QUOTA_EXCEEDED',
      409,
      { sectorId, availableQuota },
    );
  }
}
