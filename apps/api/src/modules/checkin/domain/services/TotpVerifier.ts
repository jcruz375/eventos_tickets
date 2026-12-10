import { createHmac } from 'node:crypto';
import {
  TOTP_DIGITS,
  TOTP_PERIOD_SECONDS,
  TOTP_WINDOW_STEPS,
} from '@/modules/checkin/domain/constants.js';

export interface IParsedQrPayload {
  ticketId: string;
  transferVersion: number;
  code: string;
}

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function parseQrPayload(qrPayload: string): IParsedQrPayload | null {
  const parts = qrPayload.trim().split(':');
  if (parts.length !== 3) {
    return null;
  }

  const [ticketId, versionRaw, code] = parts;
  if (!ticketId || !UUID_REGEX.test(ticketId)) {
    return null;
  }

  if (!versionRaw || !/^\d+$/.test(versionRaw)) {
    return null;
  }

  const transferVersion = Number(versionRaw);
  if (!Number.isSafeInteger(transferVersion) || transferVersion < 1) {
    return null;
  }

  if (!code || !/^\d{8}$/.test(code)) {
    return null;
  }

  return {
    ticketId,
    transferVersion,
    code,
  };
}

export function getTotpStep(timestampMs: number = Date.now()): number {
  return Math.floor(timestampMs / 1000 / TOTP_PERIOD_SECONDS);
}

function generateTotpForCounter(secret: string, counter: number): string {
  const counterBuffer = Buffer.alloc(8);
  counterBuffer.writeUInt32BE(Math.floor(counter / 0x100000000), 0);
  counterBuffer.writeUInt32BE(counter >>> 0, 4);

  const digest = createHmac('sha256', Buffer.from(secret, 'utf8')).update(counterBuffer).digest();
  const offset = digest[digest.length - 1]! & 0x0f;
  const binary =
    ((digest[offset]! & 0x7f) << 24) |
    ((digest[offset + 1]! & 0xff) << 16) |
    ((digest[offset + 2]! & 0xff) << 8) |
    (digest[offset + 3]! & 0xff);

  const otp = binary % 10 ** TOTP_DIGITS;
  return String(otp).padStart(TOTP_DIGITS, '0');
}

export function generateTotpCode(secret: string, timestampMs: number = Date.now()): string {
  return generateTotpForCounter(secret, getTotpStep(timestampMs));
}

export function verifyTotpCode(
  secret: string,
  code: string,
  timestampMs: number = Date.now(),
  windowSteps: number = TOTP_WINDOW_STEPS,
): boolean {
  if (!/^\d{8}$/.test(code)) {
    return false;
  }

  const currentStep = getTotpStep(timestampMs);
  for (let delta = -windowSteps; delta <= windowSteps; delta += 1) {
    if (generateTotpForCounter(secret, currentStep + delta) === code) {
      return true;
    }
  }

  return false;
}
