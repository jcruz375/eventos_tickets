import { z } from 'zod';

export const downloadEventCheckinBundleSchema = z.object({
  eventId: z.string().uuid('eventId inválido.'),
});

export const validateTicketOnlineSchema = z.object({
  eventId: z.string().uuid('eventId inválido.'),
  gateSectorId: z.string().uuid('gateSectorId inválido.'),
  gateName: z.string().trim().min(1, 'gateName obrigatório.').max(80),
  qrPayload: z.string().trim().min(5, 'qrPayload obrigatório.').max(256),
  clientScanId: z.string().trim().min(1).max(120).optional(),
});

export const syncOfflineCheckinsSchema = z.object({
  eventId: z.string().uuid('eventId inválido.'),
  sinceCursor: z.string().datetime().nullable().optional(),
  scans: z
    .array(
      z.object({
        clientScanId: z.string().trim().min(1).max(120),
        ticketId: z.string().uuid('ticketId inválido.'),
        gateName: z.string().trim().min(1).max(80),
        gateSectorId: z.string().uuid('gateSectorId inválido.'),
        scannedAt: z.string().datetime(),
      }),
    )
    .max(500),
});
