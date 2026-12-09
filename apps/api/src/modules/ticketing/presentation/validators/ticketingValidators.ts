import { z } from 'zod';
import { MAX_ITEMS_PER_RESERVATION, PRICING_TIERS } from '@/modules/ticketing/domain/constants.js';

export const reserveTicketItemSchema = z.object({
  sectorId: z.string().uuid('ID do setor inválido.'),
  seatId: z.string().uuid('ID do assento inválido.').nullable().optional(),
  pricingTier: z.enum(PRICING_TIERS),
});

export const reserveTicketsSchema = z.object({
  eventId: z.string().uuid('ID do evento inválido.'),
  items: z
    .array(reserveTicketItemSchema)
    .min(1, 'Selecione pelo menos 1 ingresso.')
    .max(
      MAX_ITEMS_PER_RESERVATION,
      `Máximo de ${MAX_ITEMS_PER_RESERVATION} ingressos por reserva.`,
    ),
});

export const orderIdParamSchema = z.object({
  orderId: z.string().uuid('ID do pedido inválido.'),
});

export const eventIdParamSchema = z.object({
  eventId: z.string().uuid('ID do evento inválido.'),
});

export const singleOrderQuerySchema = z.object({
  id: z.string().uuid('ID do pedido inválido.'),
});

export const transferTicketSchema = z
  .object({
    ticketId: z.string().uuid('ID do ingresso inválido.'),
    recipientEmail: z.string().trim().email('E-mail do destinatário inválido.').optional(),
    recipientCpf: z.string().trim().min(11, 'CPF do destinatário inválido.').optional(),
  })
  .refine((data) => Boolean(data.recipientEmail || data.recipientCpf), {
    message: 'Informe o e-mail ou CPF do destinatário.',
  });
