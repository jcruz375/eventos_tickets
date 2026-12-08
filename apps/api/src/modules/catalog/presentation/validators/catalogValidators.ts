import { z } from 'zod';

const mapRectSchema = z.object({
  x: z.number(),
  y: z.number(),
  width: z.number().positive(),
  height: z.number().positive(),
});

const mapLayoutSchema = z.object({
  width: z.number().positive().max(4000),
  height: z.number().positive().max(4000),
  stageLabel: z.string().trim().max(80).optional(),
  stageRect: mapRectSchema.optional(),
});

const svgShapeSchema = z.object({
  kind: z.enum(['RECT', 'POLYGON']),
  x: z.number().optional(),
  y: z.number().optional(),
  width: z.number().positive().optional(),
  height: z.number().positive().optional(),
  points: z.string().trim().max(2000).optional(),
  labelX: z.number().optional(),
  labelY: z.number().optional(),
});

export const gridConfigSchema = z.object({
  rows: z.array(z.string().trim().min(1).max(10)).min(1).max(50),
  cols: z.number().int().min(1).max(50),
  aisleAfterCols: z.array(z.number().int().min(1)).max(50),
  aisleAfterRows: z.array(z.string().trim().min(1).max(10)).max(50),
  blockedCodes: z.array(z.string().trim().min(1).max(20)).max(2000),
});

export const createEventSchema = z.object({
  title: z.string().trim().min(3).max(140),
  slug: z.string().trim().min(3).max(120).optional(),
  description: z.string().trim().max(4000).nullable().optional(),
  venueName: z.string().trim().min(2).max(140),
  coverImageKey: z.string().trim().max(500).nullable().optional(),
  mapLayout: mapLayoutSchema.nullable().optional(),
  salesOpenAt: z.coerce.date(),
  startsAt: z.coerce.date(),
  maxTicketsPerCpf: z.number().int().min(1).max(20).optional(),
  transferCutoffHours: z.number().int().min(0).max(720).optional(),
  reservationTtlSeconds: z.number().int().min(60).max(3600).optional(),
  maxConcurrentBuyers: z.number().int().min(1).max(100000).optional(),
});

export const updateEventSchema = z.object({
  title: z.string().trim().min(3).max(140).optional(),
  slug: z.string().trim().min(3).max(120).optional(),
  description: z.string().trim().max(4000).nullable().optional(),
  venueName: z.string().trim().min(2).max(140).optional(),
  coverImageKey: z.string().trim().max(500).nullable().optional(),
  mapLayout: mapLayoutSchema.optional(),
  salesOpenAt: z.coerce.date().optional(),
  startsAt: z.coerce.date().optional(),
  maxTicketsPerCpf: z.number().int().min(1).max(20).optional(),
  transferCutoffHours: z.number().int().min(0).max(720).optional(),
  reservationTtlSeconds: z.number().int().min(60).max(3600).optional(),
  maxConcurrentBuyers: z.number().int().min(1).max(100000).optional(),
});

export const createSectorSchema = z.object({
  eventId: z.string().uuid(),
  name: z.string().trim().min(2).max(80),
  kind: z.enum(['GENERAL_ADMISSION', 'SEATED']),
  capacity: z.number().int().min(1).max(100000),
  halfPriceRatio: z.number().min(0).max(1).optional(),
  svgShape: svgShapeSchema,
});

export const updateSectorSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  capacity: z.number().int().min(1).max(100000).optional(),
  halfPriceRatio: z.number().min(0).max(1).optional(),
  svgShape: svgShapeSchema.optional(),
});

export const createTicketBatchSchema = z.object({
  sectorId: z.string().uuid(),
  name: z.string().trim().min(2).max(80),
  sortOrder: z.number().int().min(1).max(100),
  priceCents: z.number().int().min(0).max(100_000_000),
  capacity: z.number().int().min(1).max(100000),
  startsAt: z.coerce.date().nullable().optional(),
  endsAt: z.coerce.date().nullable().optional(),
});

export const updateTicketBatchSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  sortOrder: z.number().int().min(1).max(100).optional(),
  priceCents: z.number().int().min(0).max(100_000_000).optional(),
  capacity: z.number().int().min(1).max(100000).optional(),
  startsAt: z.coerce.date().nullable().optional(),
  endsAt: z.coerce.date().nullable().optional(),
});
