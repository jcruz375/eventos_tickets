import { createHash, createHmac, timingSafeEqual } from 'node:crypto';

const WEBHOOK_SIGNATURE_PREFIX = 'sha256=';

export function hashCpf(digits: string, pepper: string): string {
  return createHmac('sha256', pepper).update(digits).digest('hex');
}

export function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

export function signWebhookPayload(rawBody: string | Buffer, secret: string): string {
  const digest = createHmac('sha256', secret).update(rawBody).digest('hex');
  return `${WEBHOOK_SIGNATURE_PREFIX}${digest}`;
}

export function verifyWebhookSignature(
  rawBody: string | Buffer,
  signatureHeader: string | undefined,
  secret: string,
): boolean {
  if (!signatureHeader || !signatureHeader.startsWith(WEBHOOK_SIGNATURE_PREFIX)) {
    return false;
  }
  const expected = signWebhookPayload(rawBody, secret);
  const actualBuf = Buffer.from(signatureHeader, 'utf8');
  const expectedBuf = Buffer.from(expected, 'utf8');
  if (actualBuf.length !== expectedBuf.length) {
    return false;
  }
  return timingSafeEqual(actualBuf, expectedBuf);
}
