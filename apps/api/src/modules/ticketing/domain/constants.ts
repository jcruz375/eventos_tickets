export const ORDER_STATUSES = ['RESERVED', 'PAID', 'EXPIRED', 'CANCELLED', 'REFUNDED'] as const;

export type TOrderStatus = (typeof ORDER_STATUSES)[number];

export const ORDER_ITEM_STATUSES = ['RESERVED', 'SOLD', 'EXPIRED', 'CANCELLED'] as const;

export type TOrderItemStatus = (typeof ORDER_ITEM_STATUSES)[number];

export const TICKET_STATUSES = ['ACTIVE', 'CHECKED_IN', 'CANCELLED', 'CONFLICT_FLAGGED'] as const;

export type TTicketStatus = (typeof TICKET_STATUSES)[number];

export const FRAUD_STATUSES = ['CLEAR', 'FLAGGED', 'BLOCKED'] as const;

export type TFraudStatus = (typeof FRAUD_STATUSES)[number];

export const PRICING_TIERS = ['FULL', 'HALF'] as const;

export type TPricingTier = (typeof PRICING_TIERS)[number];

export const MAX_ITEMS_PER_RESERVATION = 20;

export const RESERVATION_RATE_LIMIT = {
  policy: 'reserve',
  limit: 20,
  windowSeconds: 60,
} as const;
