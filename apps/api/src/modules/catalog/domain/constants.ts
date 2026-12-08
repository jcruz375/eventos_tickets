export const EVENT_STATUSES = [
  'DRAFT',
  'PUBLISHED',
  'SALES_OPEN',
  'SOLD_OUT',
  'CANCELLED',
  'FINISHED',
] as const;

export type TEventStatus = (typeof EVENT_STATUSES)[number];

export const PUBLIC_EVENT_STATUSES: readonly TEventStatus[] = [
  'PUBLISHED',
  'SALES_OPEN',
  'SOLD_OUT',
];

export const SECTOR_KINDS = ['GENERAL_ADMISSION', 'SEATED'] as const;

export type TSectorKind = (typeof SECTOR_KINDS)[number];

export const SEAT_STATUSES = ['AVAILABLE', 'RESERVED', 'SOLD', 'BLOCKED'] as const;

export type TSeatStatus = (typeof SEAT_STATUSES)[number];

export const TICKET_BATCH_STATUSES = ['SCHEDULED', 'ACTIVE', 'SOLD_OUT', 'CLOSED'] as const;

export type TTicketBatchStatus = (typeof TICKET_BATCH_STATUSES)[number];

export const SVG_SHAPE_KINDS = ['RECT', 'POLYGON'] as const;

export type TSvgShapeKind = (typeof SVG_SHAPE_KINDS)[number];

export const DEFAULT_MAX_TICKETS_PER_CPF = 4;
export const MIN_TICKETS_PER_CPF = 1;
export const MAX_TICKETS_PER_CPF_LIMIT = 20;

export const DEFAULT_HALF_PRICE_RATIO = 0.4;
export const MIN_HALF_PRICE_RATIO = 0;
export const MAX_HALF_PRICE_RATIO = 1;

export const DEFAULT_TRANSFER_CUTOFF_HOURS = 2;
export const MIN_TRANSFER_CUTOFF_HOURS = 0;

export const DEFAULT_RESERVATION_TTL_SECONDS = 600;
export const MIN_RESERVATION_TTL_SECONDS = 60;
export const MAX_RESERVATION_TTL_SECONDS = 3600;

export const DEFAULT_MAX_CONCURRENT_BUYERS = 500;
export const MIN_CONCURRENT_BUYERS = 1;

export const MAX_SEATS_PER_SECTOR = 2000;
export const MAX_GRID_COLS = 50;
export const MAX_GRID_ROWS = 50;

export const MIN_EVENT_TITLE_LENGTH = 3;
export const MAX_EVENT_TITLE_LENGTH = 140;

export const MIN_EVENT_SLUG_LENGTH = 3;
export const MAX_EVENT_SLUG_LENGTH = 120;

export const MIN_SECTOR_NAME_LENGTH = 2;
export const MAX_SECTOR_NAME_LENGTH = 80;

export const MIN_BATCH_NAME_LENGTH = 2;
export const MAX_BATCH_NAME_LENGTH = 80;

export const DEFAULT_MAP_WIDTH = 800;
export const DEFAULT_MAP_HEIGHT = 500;
