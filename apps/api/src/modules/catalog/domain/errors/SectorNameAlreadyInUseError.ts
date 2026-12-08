import { DomainError } from '@/shared/domain/DomainError.js';

export class SectorNameAlreadyInUseError extends DomainError {
  public constructor(name: string) {
    super('Já existe um setor com este nome neste evento.', 'SECTOR_NAME_ALREADY_IN_USE', 409, {
      name,
    });
  }
}
