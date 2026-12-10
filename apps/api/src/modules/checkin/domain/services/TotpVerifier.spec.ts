import { describe, expect, it } from 'vitest';
import {
  generateTotpCode,
  parseQrPayload,
  verifyTotpCode,
} from '@/modules/checkin/domain/services/TotpVerifier.js';

describe('TotpVerifier', () => {
  const secret = 'totp-secret-for-tests-123456';
  const ticketId = '11111111-1111-4111-8111-111111111111';

  it('parses valid QR payload <ticketId>:<transferVersion>:<code8>', () => {
    const parsed = parseQrPayload(`${ticketId}:2:12345678`);
    expect(parsed).toEqual({
      ticketId,
      transferVersion: 2,
      code: '12345678',
    });
  });

  it('rejects malformed QR payloads', () => {
    expect(parseQrPayload('invalid')).toBeNull();
    expect(parseQrPayload(`${ticketId}:0:12345678`)).toBeNull();
    expect(parseQrPayload(`${ticketId}:1:1234567`)).toBeNull();
    expect(parseQrPayload('not-a-uuid:1:12345678')).toBeNull();
  });

  it('accepts TOTP codes within -30s, 0s, and +30s clock skew', () => {
    const baseMs = 1_700_000_010_000;
    const codeAtBase = generateTotpCode(secret, baseMs);

    expect(verifyTotpCode(secret, codeAtBase, baseMs)).toBe(true);
    expect(verifyTotpCode(secret, codeAtBase, baseMs - 30_000)).toBe(true);
    expect(verifyTotpCode(secret, codeAtBase, baseMs + 30_000)).toBe(true);
  });

  it('rejects TOTP codes outside +-30s window (-60s and +60s)', () => {
    const baseMs = 1_700_000_010_000;
    const codeAtBase = generateTotpCode(secret, baseMs);

    expect(verifyTotpCode(secret, codeAtBase, baseMs - 60_000)).toBe(false);
    expect(verifyTotpCode(secret, codeAtBase, baseMs + 60_000)).toBe(false);
  });
});
