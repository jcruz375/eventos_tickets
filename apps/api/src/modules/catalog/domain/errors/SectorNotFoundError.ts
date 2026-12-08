import { DomainError } from '@/shared/domain/DomainError.js';

export class SectorNotFoundError extends DomainError {
  public constructor(sectorId: string) {
    super('Setor não encontrado.', 'SECTOR_NOT_FOUND', 404, { sectorId });
  }
}
