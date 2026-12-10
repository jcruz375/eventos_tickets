import { decryptAes256Gcm, encryptAes256Gcm } from './aes256Gcm';

describe('aes256Gcm', () => {
  const keyHex = '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef';

  it('encrypts and decrypts round-trip', () => {
    const plaintext = 'Maria Silva|totp-secret-123';
    const encrypted = encryptAes256Gcm(plaintext, keyHex);

    expect(encrypted).not.toContain('Maria');
    expect(encrypted).not.toContain('totp-secret');
    expect(decryptAes256Gcm(encrypted, keyHex)).toBe(plaintext);
  });

  it('uses unique IVs for identical plaintexts', () => {
    const a = encryptAes256Gcm('same-secret', keyHex);
    const b = encryptAes256Gcm('same-secret', keyHex);
    expect(a).not.toBe(b);
  });

  it('rejects tampered ciphertext', () => {
    const encrypted = encryptAes256Gcm('secret-value', keyHex);
    const parts = encrypted.split(':');
    const tampered = `${parts[0]}:${parts[1]}:ff${parts[2]?.slice(2) ?? ''}`;
    expect(() => decryptAes256Gcm(tampered, keyHex)).toThrow();
  });
});
