import type { Cpf } from '@/modules/identity/domain/value-objects/Cpf.js';

export interface IProtectedCpf {
  encrypted: string;
  hash: string;
  masked: string;
}

export interface ICpfProtectionService {
  protect(cpf: Cpf): IProtectedCpf;
  hashDigits(digits: string): string;
  decrypt(cpfEncrypted: string): string;
}
