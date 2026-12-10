export const CHECKIN_RESULTS = [
  'APPROVED',
  'ALREADY_USED',
  'WRONG_SECTOR',
  'INVALID_QR',
  'EXPIRED_QR',
  'CANCELLED',
  'TRANSFERRED',
  'CONFLICT_OFFLINE',
] as const;

export type TCheckinResult = (typeof CHECKIN_RESULTS)[number];

export const TOTP_PERIOD_SECONDS = 30;
export const TOTP_DIGITS = 8;
export const TOTP_WINDOW_STEPS = 1;
