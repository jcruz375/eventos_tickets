export interface ITotpSecretProtector {
  generateAndEncrypt(): string;
  decrypt(encrypted: string): string;
}
