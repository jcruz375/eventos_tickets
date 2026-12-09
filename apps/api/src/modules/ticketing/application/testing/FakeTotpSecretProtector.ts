import { randomUUID } from 'node:crypto';
import type { ITotpSecretProtector } from '@/modules/ticketing/application/ports/ITotpSecretProtector.js';

export class FakeTotpSecretProtector implements ITotpSecretProtector {
  public generateAndEncrypt(): string {
    return `enc:totp:${randomUUID()}`;
  }

  public decrypt(encrypted: string): string {
    return encrypted.replace(/^enc:totp:/, '');
  }
}
