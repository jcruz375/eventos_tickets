import { z } from 'zod';

export const orderPaymentQuerySchema = z.object({
  orderId: z.string().uuid(),
});

export const startCheckoutSchema = z.object({
  orderId: z.string().uuid(),
  method: z.enum(['PIX', 'CARD']),
  cardHolderName: z.string().trim().min(2).max(120).nullable().optional(),
  cardLast4: z
    .string()
    .trim()
    .regex(/^\d{4}$/)
    .nullable()
    .optional(),
  cardBrand: z.string().trim().min(2).max(30).nullable().optional(),
  simulateFailure: z.boolean().optional(),
});

export const cancelAndRefundOrderSchema = z.object({
  orderId: z.string().uuid(),
  reason: z.string().trim().max(300).nullable().optional(),
});
