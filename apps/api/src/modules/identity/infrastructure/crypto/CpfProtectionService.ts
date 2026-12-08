import type {
  ICpfProtectionService,
  IProtectedCpf,
} from '@/modules/identity/application/ports/ICpfProtectionService.js';
import type { Cpf } from '@/modules/identity/domain/value-objects/Cpf.js';
import { decryptAes256Gcm, encryptAes256Gcm } from '@/shared/infrastructure/crypto/aesGcm.js';
import { hashCpf } from '@/shared/infrastructure/crypto/hmac.js';

export class CpfProtectionService implements ICpfProtectionService {
  public constructor(
    private readonly encryptionKeyHex: string,
    private readonly pepper: string,
  ) {}

  public protect(cpf: Cpf): IProtectedCpf {
    return {
      encrypted: encryptAes256Gcm(cpf.digits, this.encryptionKeyHex),
      hash: this.hashDigits(cpf.digits),
      masked: cpf.masked,
    };
  }

  public hashDigits(digits: string): string {
    return hashCpf(digits, this.pepper);
  }

  public decrypt(cpfEncrypted: string): string {
    return decryptAes256Gcm(cpfEncrypted, this.encryptionKeyHex);
  }
}
