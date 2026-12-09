import { randomBytes } from 'node:crypto';
import type { ITotpSecretProtector } from '@/modules/ticketing/application/ports/ITotpSecretProtector.js';
import { decryptAes256Gcm, encryptAes256Gcm } from '@/shared/infrastructure/crypto/aesGcm.js';

const TOTP_SECRET_BYTES = 20;

export class AesTotpSecretProtector implements ITotpSecretProtector {
  public constructor(private readonly encryptionKeyHex: string) {}

  public generateAndEncrypt(): string {
    const secretHex = randomBytes(TOTP_SECRET_BYTES).toString('hex');
    return encryptAes256Gcm(secretHex, this.encryptionKeyHex);
  }

  public decrypt(encrypted: string): string {
    return decryptAes256Gcm(encrypted, this.encryptionKeyHex);
  }
}
