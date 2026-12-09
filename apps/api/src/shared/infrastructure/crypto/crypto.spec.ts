import { describe, expect, it } from 'vitest';
import { decryptAes256Gcm, encryptAes256Gcm } from '@/shared/infrastructure/crypto/aesGcm.js';
import {
  hashCpf,
  hashToken,
  signWebhookPayload,
  verifyWebhookSignature,
} from '@/shared/infrastructure/crypto/hmac.js';

const KEY = '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef';

describe('aesGcm', () => {
  it('round-trips plaintext', () => {
    const encrypted = encryptAes256Gcm('12345678909', KEY);
    expect(encrypted).not.toContain('12345678909');
    expect(decryptAes256Gcm(encrypted, KEY)).toBe('12345678909');
  });

  it('uses a random IV per encryption', () => {
    expect(encryptAes256Gcm('a', KEY)).not.toBe(encryptAes256Gcm('a', KEY));
  });

  it('rejects tampered ciphertext', () => {
    const [iv, tag, data] = encryptAes256Gcm('secret', KEY).split(':') as [string, string, string];
    const tampered = `${iv}:${tag}:${data.replace(/.$/, data.endsWith('0') ? '1' : '0')}`;
    expect(() => decryptAes256Gcm(tampered, KEY)).toThrow();
  });

  it('rejects invalid key length and format', () => {
    expect(() => encryptAes256Gcm('a', 'abcd')).toThrow();
    expect(() => decryptAes256Gcm('only-one-part', KEY)).toThrow();
  });
});

describe('hmac', () => {
  it('hashCpf is deterministic and pepper-dependent', () => {
    expect(hashCpf('12345678909', 'pepper-1')).toBe(hashCpf('12345678909', 'pepper-1'));
    expect(hashCpf('12345678909', 'pepper-1')).not.toBe(hashCpf('12345678909', 'pepper-2'));
    expect(hashCpf('12345678909', 'pepper-1')).toMatch(/^[0-9a-f]{64}$/);
  });

  it('hashToken returns sha256 hex', () => {
    expect(hashToken('abc')).toMatch(/^[0-9a-f]{64}$/);
  });

  it('signs and verifies webhook payloads with timingSafeEqual', () => {
    const payload = JSON.stringify({ externalId: 'gw_123', status: 'APPROVED' });
    const signature = signWebhookPayload(payload, 'super-secret-key-123');

    expect(signature).toMatch(/^sha256=[0-9a-f]{64}$/);
    expect(verifyWebhookSignature(payload, signature, 'super-secret-key-123')).toBe(true);
    expect(verifyWebhookSignature(Buffer.from(payload), signature, 'super-secret-key-123')).toBe(
      true,
    );
    expect(verifyWebhookSignature(payload, undefined, 'super-secret-key-123')).toBe(false);
    expect(verifyWebhookSignature(payload, 'invalid-prefix', 'super-secret-key-123')).toBe(false);
    expect(verifyWebhookSignature(payload, `${signature}00`, 'super-secret-key-123')).toBe(false);
    expect(verifyWebhookSignature(payload, signature, 'wrong-secret-key-123')).toBe(false);
  });
});
