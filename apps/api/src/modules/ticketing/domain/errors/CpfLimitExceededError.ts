import { DomainError } from '@/shared/domain/DomainError.js';

export class CpfLimitExceededError extends DomainError {
  public constructor(maxTicketsPerCpf: number, currentCount: number) {
    super(
      `Limite máximo de ${maxTicketsPerCpf} ingressos por CPF atingido para este evento.`,
      'CPF_LIMIT_EXCEEDED',
      409,
      { maxTicketsPerCpf, currentCount },
    );
  }
}
