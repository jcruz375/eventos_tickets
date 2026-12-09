import {
  buildTicketQrPayload,
  generateTotpCode,
  getTotpRemainingSeconds,
  verifyTotpCode,
} from './totp';

describe('TOTP RFC 6238 (HMAC-SHA256, 30s, 8 digits)', () => {
  const secret = 'JBSWY3DPEHPK3PXP_TEST_SECRET';

  it('generates an 8-digit code and rotates every 30 seconds', () => {
    const t0 = 1_700_000_010_000;
    const tSameWindow = 1_700_000_025_000;
    const tNextWindow = 1_700_000_040_000;

    const c0 = generateTotpCode(secret, t0);
    const cSame = generateTotpCode(secret, tSameWindow);
    const cNext = generateTotpCode(secret, tNextWindow);

    expect(c0).toMatch(/^\d{8}$/);
    expect(cSame).toBe(c0);
    expect(cNext).not.toBe(c0);
  });

  it('builds ticketId:transferVersion:code payload', () => {
    const t = 1_700_000_010_000;
    const payload = buildTicketQrPayload('ticket-123', 2, secret, t);
    const parts = payload.split(':');
    expect(parts).toHaveLength(3);
    expect(parts[0]).toBe('ticket-123');
    expect(parts[1]).toBe('2');
    expect(parts[2]).toMatch(/^\d{8}$/);
  });

  it('accepts clock skew of -30s, 0s, +30s and rejects +-60s', () => {
    const t = 1_700_000_010_000;
    const codeAtT = generateTotpCode(secret, t);

    expect(verifyTotpCode(secret, codeAtT, t)).toBe(true);
    expect(verifyTotpCode(secret, codeAtT, t - 30_000)).toBe(true);
    expect(verifyTotpCode(secret, codeAtT, t + 30_000)).toBe(true);
    expect(verifyTotpCode(secret, codeAtT, t - 60_000)).toBe(false);
    expect(verifyTotpCode(secret, codeAtT, t + 60_000)).toBe(false);
  });

  it('computes remaining seconds in 30s window', () => {
    expect(getTotpRemainingSeconds(30_000)).toBe(30);
    expect(getTotpRemainingSeconds(45_000)).toBe(15);
    expect(getTotpRemainingSeconds(59_000)).toBe(1);
  });
});
