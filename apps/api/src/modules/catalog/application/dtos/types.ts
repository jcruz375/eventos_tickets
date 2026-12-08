import type {
  TEventStatus,
  TSeatStatus,
  TSectorKind,
  TTicketBatchStatus,
} from '@/modules/catalog/domain/constants.js';
import type { Event } from '@/modules/catalog/domain/entities/Event.js';
import type { Seat } from '@/modules/catalog/domain/entities/Seat.js';
import type { Sector } from '@/modules/catalog/domain/entities/Sector.js';
import type { TicketBatch } from '@/modules/catalog/domain/entities/TicketBatch.js';
import type { IGridConfig, IMapLayout, ISvgShape } from '@/modules/catalog/domain/types.js';

export interface IEventOutput {
  id: string;
  organizerId: string;
  title: string;
  slug: string;
  description: string | null;
  venueName: string;
  status: TEventStatus;
  coverImageKey: string | null;
  coverImageUrl: string | null;
  mapLayout: IMapLayout;
  salesOpenAt: string;
  startsAt: string;
  maxTicketsPerCpf: number;
  transferCutoffHours: number;
  reservationTtlSeconds: number;
  maxConcurrentBuyers: number;
  createdAt: string;
}

export interface IEventConnectionOutput {
  items: IEventOutput[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface ISectorOutput {
  id: string;
  eventId: string;
  name: string;
  kind: TSectorKind;
  capacity: number;
  halfPriceRatio: number;
  halfPriceQuota: number;
  halfPriceReservedCount: number;
  halfPriceSoldCount: number;
  svgShape: ISvgShape;
  gridConfig: IGridConfig | null;
}

export interface ISeatOutput {
  id: string;
  sectorId: string;
  rowLabel: string;
  colNumber: number;
  code: string;
  status: TSeatStatus;
  isBlocked: boolean;
}

export interface ITicketBatchOutput {
  id: string;
  sectorId: string;
  name: string;
  sortOrder: number;
  priceCents: number;
  capacity: number;
  reservedCount: number;
  soldCount: number;
  status: TTicketBatchStatus;
  startsAt: string | null;
  endsAt: string | null;
}

export interface ICreateEventInput {
  organizerId: string;
  title: string;
  slug?: string;
  description?: string | null;
  venueName: string;
  coverImageKey?: string | null;
  mapLayout?: IMapLayout | null;
  salesOpenAt: Date;
  startsAt: Date;
  maxTicketsPerCpf?: number;
  transferCutoffHours?: number;
  reservationTtlSeconds?: number;
  maxConcurrentBuyers?: number;
}

export interface IUpdateEventInput {
  eventId: string;
  organizerId: string;
  title?: string;
  slug?: string;
  description?: string | null;
  venueName?: string;
  coverImageKey?: string | null;
  mapLayout?: IMapLayout;
  salesOpenAt?: Date;
  startsAt?: Date;
  maxTicketsPerCpf?: number;
  transferCutoffHours?: number;
  reservationTtlSeconds?: number;
  maxConcurrentBuyers?: number;
}

export interface IListPublicEventsInput {
  search?: string;
  page?: number;
  limit?: number;
}

export interface IListOrganizerEventsInput {
  organizerId: string;
  page?: number;
  limit?: number;
}

export interface ICreateSectorInput {
  eventId: string;
  organizerId: string;
  name: string;
  kind: TSectorKind;
  capacity: number;
  halfPriceRatio?: number;
  svgShape: ISvgShape;
}

export interface IUpdateSectorInput {
  sectorId: string;
  organizerId: string;
  name?: string;
  capacity?: number;
  halfPriceRatio?: number;
  svgShape?: ISvgShape;
}

export interface IGenerateSectorSeatsInput {
  sectorId: string;
  organizerId: string;
  gridConfig: IGridConfig;
}

export interface ICreateTicketBatchInput {
  sectorId: string;
  organizerId: string;
  name: string;
  sortOrder: number;
  priceCents: number;
  capacity: number;
  startsAt?: Date | null;
  endsAt?: Date | null;
}

export interface IUpdateTicketBatchInput {
  batchId: string;
  organizerId: string;
  name?: string;
  sortOrder?: number;
  priceCents?: number;
  capacity?: number;
  startsAt?: Date | null;
  endsAt?: Date | null;
}

export interface ICreateCoverUploadPresignInput {
  organizerId: string;
  filename: string;
  contentType: string;
  sizeBytes: number;
}

export interface ICoverUploadPresignOutput {
  uploadUrl: string;
  publicUrl: string;
  key: string;
  expiresAt: string;
}

export function toEventOutput(
  event: Event,
  resolveCoverUrl?: (key: string) => string,
): IEventOutput {
  const coverImageKey = event.coverImageKey;
  return {
    id: event.id,
    organizerId: event.organizerId,
    title: event.title,
    slug: event.slug.value,
    description: event.description,
    venueName: event.venueName,
    status: event.status,
    coverImageKey,
    coverImageUrl: coverImageKey && resolveCoverUrl ? resolveCoverUrl(coverImageKey) : null,
    mapLayout: event.mapLayout,
    salesOpenAt: event.salesOpenAt.toISOString(),
    startsAt: event.startsAt.toISOString(),
    maxTicketsPerCpf: event.maxTicketsPerCpf,
    transferCutoffHours: event.transferCutoffHours,
    reservationTtlSeconds: event.reservationTtlSeconds,
    maxConcurrentBuyers: event.maxConcurrentBuyers,
    createdAt: event.createdAt.toISOString(),
  };
}

export function toSectorOutput(sector: Sector): ISectorOutput {
  return {
    id: sector.id,
    eventId: sector.eventId,
    name: sector.name,
    kind: sector.kind,
    capacity: sector.capacity,
    halfPriceRatio: sector.halfPriceRatio,
    halfPriceQuota: sector.halfPriceQuota,
    halfPriceReservedCount: sector.halfPriceReservedCount,
    halfPriceSoldCount: sector.halfPriceSoldCount,
    svgShape: sector.svgShape,
    gridConfig: sector.gridConfig,
  };
}

export function toSeatOutput(seat: Seat): ISeatOutput {
  return {
    id: seat.id,
    sectorId: seat.sectorId,
    rowLabel: seat.rowLabel,
    colNumber: seat.colNumber,
    code: seat.code,
    status: seat.status,
    isBlocked: seat.isBlocked,
  };
}

export function toTicketBatchOutput(batch: TicketBatch): ITicketBatchOutput {
  return {
    id: batch.id,
    sectorId: batch.sectorId,
    name: batch.name,
    sortOrder: batch.sortOrder,
    priceCents: batch.price.cents,
    capacity: batch.capacity,
    reservedCount: batch.reservedCount,
    soldCount: batch.soldCount,
    status: batch.status,
    startsAt: batch.startsAt ? batch.startsAt.toISOString() : null,
    endsAt: batch.endsAt ? batch.endsAt.toISOString() : null,
  };
}
