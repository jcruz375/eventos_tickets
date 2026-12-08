import type {
  ICpfProtectionService,
  IProtectedCpf,
} from '@/modules/identity/application/ports/ICpfProtectionService.js';
import type { Cpf } from '@/modules/identity/domain/value-objects/Cpf.js';

export class FakeCpfProtectionService implements ICpfProtectionService {
  public protect(cpf: Cpf): IProtectedCpf {
    return {
      encrypted: `enc:${cpf.digits}`,
      hash: this.hashDigits(cpf.digits),
      masked: cpf.masked,
    };
  }

  public hashDigits(digits: string): string {
    return `hash:${digits}`;
  }

  public decrypt(cpfEncrypted: string): string {
    return cpfEncrypted.replace('enc:', '');
  }
}
