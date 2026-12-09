export const PAYMENT_METHODS = ['PIX', 'CARD'] as const;
export type TPaymentMethod = (typeof PAYMENT_METHODS)[number];

export const PAYMENT_STATUSES = ['PENDING', 'APPROVED', 'FAILED', 'REFUNDED'] as const;
export type TPaymentStatus = (typeof PAYMENT_STATUSES)[number];

export const CHECKOUT_RATE_LIMIT = {
  policy: 'checkout',
  limit: 15,
  windowSeconds: 60,
} as const;
