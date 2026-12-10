import type { TypedDocumentNode as DocumentNode } from '@graphql-typed-document-node/core';
export type Maybe<T> = T | null;
export type InputMaybe<T> = Maybe<T>;
export type Exact<T extends { [key: string]: unknown }> = { [K in keyof T]: T[K] };
export type MakeOptional<T, K extends keyof T> = Omit<T, K> & { [SubKey in K]?: Maybe<T[SubKey]> };
export type MakeMaybe<T, K extends keyof T> = Omit<T, K> & { [SubKey in K]: Maybe<T[SubKey]> };
export type MakeEmpty<T extends { [key: string]: unknown }, K extends keyof T> = { [_ in K]?: never };
export type Incremental<T> = T | { [P in keyof T]?: P extends ' $fragmentName' | '__typename' ? T[P] : never };
/** All built-in and custom scalars, mapped to their actual values */
export type Scalars = {
  ID: { input: string; output: string; }
  String: { input: string; output: string; }
  Boolean: { input: boolean; output: boolean; }
  Int: { input: number; output: number; }
  Float: { input: number; output: number; }
  DateTime: { input: string; output: string; }
  UUID: { input: string; output: string; }
};

export type AuthPayload = {
  __typename?: 'AuthPayload';
  accessToken: Scalars['String']['output'];
  refreshToken: Scalars['String']['output'];
  user: AuthUser;
};

export type AuthUser = {
  __typename?: 'AuthUser';
  cpfMasked: Scalars['String']['output'];
  createdAt: Scalars['DateTime']['output'];
  email: Scalars['String']['output'];
  id: Scalars['UUID']['output'];
  name: Scalars['String']['output'];
  role: UserRole;
};

export type CancelAndRefundOrderInput = {
  orderId: Scalars['UUID']['input'];
  reason?: InputMaybe<Scalars['String']['input']>;
};

export type CheckinBundleTicket = {
  __typename?: 'CheckinBundleTicket';
  checkedInAt?: Maybe<Scalars['DateTime']['output']>;
  checkedInGate?: Maybe<Scalars['String']['output']>;
  eventId: Scalars['UUID']['output'];
  ownerName: Scalars['String']['output'];
  pricingTier: PricingTier;
  seatId?: Maybe<Scalars['UUID']['output']>;
  sectorId: Scalars['UUID']['output'];
  sectorName: Scalars['String']['output'];
  status: TicketStatus;
  ticketId: Scalars['UUID']['output'];
  totpSecret: Scalars['String']['output'];
  transferVersion: Scalars['Int']['output'];
};

export type CheckinConflictAlert = {
  __typename?: 'CheckinConflictAlert';
  detectedAt: Scalars['DateTime']['output'];
  eventId: Scalars['UUID']['output'];
  firstGate: Scalars['String']['output'];
  firstScannedAt: Scalars['DateTime']['output'];
  id: Scalars['UUID']['output'];
  secondGate: Scalars['String']['output'];
  secondScannedAt: Scalars['DateTime']['output'];
  ticketId: Scalars['UUID']['output'];
};

export enum CheckinFeedbackColor {
  Green = 'GREEN',
  Red = 'RED',
  Yellow = 'YELLOW'
}

export enum CheckinResult {
  AlreadyUsed = 'ALREADY_USED',
  Approved = 'APPROVED',
  Cancelled = 'CANCELLED',
  ConflictOffline = 'CONFLICT_OFFLINE',
  ExpiredQr = 'EXPIRED_QR',
  InvalidQr = 'INVALID_QR',
  Transferred = 'TRANSFERRED',
  WrongSector = 'WRONG_SECTOR'
}

export type CreateEventInput = {
  coverImageKey?: InputMaybe<Scalars['String']['input']>;
  description?: InputMaybe<Scalars['String']['input']>;
  mapLayout?: InputMaybe<MapLayoutInput>;
  maxConcurrentBuyers?: InputMaybe<Scalars['Int']['input']>;
  maxTicketsPerCpf?: InputMaybe<Scalars['Int']['input']>;
  reservationTtlSeconds?: InputMaybe<Scalars['Int']['input']>;
  salesOpenAt: Scalars['DateTime']['input'];
  slug?: InputMaybe<Scalars['String']['input']>;
  startsAt: Scalars['DateTime']['input'];
  title: Scalars['String']['input'];
  transferCutoffHours?: InputMaybe<Scalars['Int']['input']>;
  venueName: Scalars['String']['input'];
};

export type CreateSectorInput = {
  capacity: Scalars['Int']['input'];
  eventId: Scalars['UUID']['input'];
  halfPriceRatio?: InputMaybe<Scalars['Float']['input']>;
  kind: SectorKind;
  name: Scalars['String']['input'];
  svgShape: SvgShapeInput;
};

export type CreateTicketBatchInput = {
  capacity: Scalars['Int']['input'];
  endsAt?: InputMaybe<Scalars['DateTime']['input']>;
  name: Scalars['String']['input'];
  priceCents: Scalars['Int']['input'];
  sectorId: Scalars['UUID']['input'];
  sortOrder: Scalars['Int']['input'];
  startsAt?: InputMaybe<Scalars['DateTime']['input']>;
};

export type Event = {
  __typename?: 'Event';
  coverImageKey?: Maybe<Scalars['String']['output']>;
  coverImageUrl?: Maybe<Scalars['String']['output']>;
  createdAt: Scalars['DateTime']['output'];
  description?: Maybe<Scalars['String']['output']>;
  id: Scalars['UUID']['output'];
  mapLayout: MapLayout;
  maxConcurrentBuyers: Scalars['Int']['output'];
  maxTicketsPerCpf: Scalars['Int']['output'];
  organizerId: Scalars['UUID']['output'];
  reservationTtlSeconds: Scalars['Int']['output'];
  salesOpenAt: Scalars['DateTime']['output'];
  sectors: Array<Sector>;
  slug: Scalars['String']['output'];
  startsAt: Scalars['DateTime']['output'];
  status: EventStatus;
  title: Scalars['String']['output'];
  transferCutoffHours: Scalars['Int']['output'];
  venueName: Scalars['String']['output'];
};

export type EventCheckinBundle = {
  __typename?: 'EventCheckinBundle';
  eventId: Scalars['UUID']['output'];
  eventTitle: Scalars['String']['output'];
  generatedAt: Scalars['DateTime']['output'];
  tickets: Array<CheckinBundleTicket>;
};

export type EventConnection = {
  __typename?: 'EventConnection';
  items: Array<Event>;
  limit: Scalars['Int']['output'];
  page: Scalars['Int']['output'];
  total: Scalars['Int']['output'];
  totalPages: Scalars['Int']['output'];
};

export enum EventStatus {
  Cancelled = 'CANCELLED',
  Draft = 'DRAFT',
  Finished = 'FINISHED',
  Published = 'PUBLISHED',
  SalesOpen = 'SALES_OPEN',
  SoldOut = 'SOLD_OUT'
}

export type EventsFilterInput = {
  search?: InputMaybe<Scalars['String']['input']>;
};

export enum FraudStatus {
  Blocked = 'BLOCKED',
  Clear = 'CLEAR',
  Flagged = 'FLAGGED'
}

export type GridConfig = {
  __typename?: 'GridConfig';
  aisleAfterCols: Array<Scalars['Int']['output']>;
  aisleAfterRows: Array<Scalars['String']['output']>;
  blockedCodes: Array<Scalars['String']['output']>;
  cols: Scalars['Int']['output'];
  rows: Array<Scalars['String']['output']>;
};

export type GridConfigInput = {
  aisleAfterCols: Array<Scalars['Int']['input']>;
  aisleAfterRows: Array<Scalars['String']['input']>;
  blockedCodes: Array<Scalars['String']['input']>;
  cols: Scalars['Int']['input'];
  rows: Array<Scalars['String']['input']>;
};

export type HealthStatus = {
  __typename?: 'HealthStatus';
  service: Scalars['String']['output'];
  status: Scalars['String']['output'];
  timestamp: Scalars['DateTime']['output'];
};

export type LoginInput = {
  email: Scalars['String']['input'];
  password: Scalars['String']['input'];
};

export type LogoutInput = {
  refreshToken?: InputMaybe<Scalars['String']['input']>;
};

export type MapLayout = {
  __typename?: 'MapLayout';
  height: Scalars['Float']['output'];
  stageLabel?: Maybe<Scalars['String']['output']>;
  stageRect?: Maybe<MapRect>;
  width: Scalars['Float']['output'];
};

export type MapLayoutInput = {
  height: Scalars['Float']['input'];
  stageLabel?: InputMaybe<Scalars['String']['input']>;
  stageRect?: InputMaybe<MapRectInput>;
  width: Scalars['Float']['input'];
};

export type MapRect = {
  __typename?: 'MapRect';
  height: Scalars['Float']['output'];
  width: Scalars['Float']['output'];
  x: Scalars['Float']['output'];
  y: Scalars['Float']['output'];
};

export type MapRectInput = {
  height: Scalars['Float']['input'];
  width: Scalars['Float']['input'];
  x: Scalars['Float']['input'];
  y: Scalars['Float']['input'];
};

export type Mutation = {
  __typename?: 'Mutation';
  _empty?: Maybe<Scalars['Boolean']['output']>;
  cancelAndRefundOrder: Order;
  cancelReservation: Order;
  createEvent: Event;
  createSector: Sector;
  createTicketBatch: TicketBatch;
  deleteSector: Scalars['Boolean']['output'];
  deleteTicketBatch: Scalars['Boolean']['output'];
  generateSectorSeats: Sector;
  joinWaitingRoom: QueueStatus;
  login: AuthPayload;
  logout: Scalars['Boolean']['output'];
  publishEvent: Event;
  publishQueueAnnouncement: QueueAnnouncement;
  refreshSession: AuthPayload;
  register: AuthPayload;
  reserveTickets: Order;
  startCheckout: Payment;
  syncOfflineCheckins: SyncOfflineCheckinsPayload;
  transferTicket: Ticket;
  updateEvent: Event;
  updateSector: Sector;
  updateTicketBatch: TicketBatch;
  validateTicketOnline: ValidateTicketOnlinePayload;
};


export type MutationCancelAndRefundOrderArgs = {
  input: CancelAndRefundOrderInput;
};


export type MutationCancelReservationArgs = {
  orderId: Scalars['UUID']['input'];
};


export type MutationCreateEventArgs = {
  input: CreateEventInput;
};


export type MutationCreateSectorArgs = {
  input: CreateSectorInput;
};


export type MutationCreateTicketBatchArgs = {
  input: CreateTicketBatchInput;
};


export type MutationDeleteSectorArgs = {
  id: Scalars['UUID']['input'];
};


export type MutationDeleteTicketBatchArgs = {
  id: Scalars['UUID']['input'];
};


export type MutationGenerateSectorSeatsArgs = {
  gridConfig: GridConfigInput;
  sectorId: Scalars['UUID']['input'];
};


export type MutationJoinWaitingRoomArgs = {
  eventId: Scalars['UUID']['input'];
};


export type MutationLoginArgs = {
  input: LoginInput;
};


export type MutationLogoutArgs = {
  input?: InputMaybe<LogoutInput>;
};


export type MutationPublishEventArgs = {
  id: Scalars['UUID']['input'];
};


export type MutationPublishQueueAnnouncementArgs = {
  eventId: Scalars['UUID']['input'];
  message: Scalars['String']['input'];
};


export type MutationRefreshSessionArgs = {
  input?: InputMaybe<RefreshSessionInput>;
};


export type MutationRegisterArgs = {
  input: RegisterInput;
};


export type MutationReserveTicketsArgs = {
  input: ReserveTicketsInput;
};


export type MutationStartCheckoutArgs = {
  input: StartCheckoutInput;
};


export type MutationSyncOfflineCheckinsArgs = {
  eventId: Scalars['UUID']['input'];
  scans: Array<OfflineCheckinScanInput>;
  sinceCursor?: InputMaybe<Scalars['DateTime']['input']>;
};


export type MutationTransferTicketArgs = {
  input: TransferTicketInput;
};


export type MutationUpdateEventArgs = {
  id: Scalars['UUID']['input'];
  input: UpdateEventInput;
};


export type MutationUpdateSectorArgs = {
  id: Scalars['UUID']['input'];
  input: UpdateSectorInput;
};


export type MutationUpdateTicketBatchArgs = {
  id: Scalars['UUID']['input'];
  input: UpdateTicketBatchInput;
};


export type MutationValidateTicketOnlineArgs = {
  clientScanId?: InputMaybe<Scalars['String']['input']>;
  eventId: Scalars['UUID']['input'];
  gateName: Scalars['String']['input'];
  gateSectorId: Scalars['UUID']['input'];
  qrPayload: Scalars['String']['input'];
};

export type OfflineCheckinScanInput = {
  clientScanId: Scalars['String']['input'];
  gateName: Scalars['String']['input'];
  gateSectorId: Scalars['UUID']['input'];
  scannedAt: Scalars['DateTime']['input'];
  ticketId: Scalars['UUID']['input'];
};

export type Order = {
  __typename?: 'Order';
  buyerId: Scalars['UUID']['output'];
  cancelledAt?: Maybe<Scalars['DateTime']['output']>;
  createdAt: Scalars['DateTime']['output'];
  eventId: Scalars['UUID']['output'];
  expiresAt: Scalars['DateTime']['output'];
  fraudStatus: FraudStatus;
  id: Scalars['UUID']['output'];
  items: Array<OrderItem>;
  paidAt?: Maybe<Scalars['DateTime']['output']>;
  payment?: Maybe<Payment>;
  remainingSeconds: Scalars['Int']['output'];
  status: OrderStatus;
  totalCents: Scalars['Int']['output'];
};

export type OrderItem = {
  __typename?: 'OrderItem';
  batchId: Scalars['UUID']['output'];
  id: Scalars['UUID']['output'];
  orderId: Scalars['UUID']['output'];
  pricingTier: PricingTier;
  seatId?: Maybe<Scalars['UUID']['output']>;
  sectorId: Scalars['UUID']['output'];
  status: OrderItemStatus;
  unitPriceCents: Scalars['Int']['output'];
};

export enum OrderItemStatus {
  Cancelled = 'CANCELLED',
  Expired = 'EXPIRED',
  Reserved = 'RESERVED',
  Sold = 'SOLD'
}

export enum OrderStatus {
  Cancelled = 'CANCELLED',
  Expired = 'EXPIRED',
  Paid = 'PAID',
  Refunded = 'REFUNDED',
  Reserved = 'RESERVED'
}

export type OrganizerLiveMetrics = {
  __typename?: 'OrganizerLiveMetrics';
  abandonmentRate: Scalars['Float']['output'];
  eventId: Scalars['UUID']['output'];
  queueSize: Scalars['Int']['output'];
  reservedStockCount: Scalars['Int']['output'];
  salesPerMinute: Scalars['Int']['output'];
  updatedAt: Scalars['DateTime']['output'];
};

export type OrganizerOrder = {
  __typename?: 'OrganizerOrder';
  buyerCpfMasked: Scalars['String']['output'];
  buyerId: Scalars['UUID']['output'];
  buyerName: Scalars['String']['output'];
  cancelledAt?: Maybe<Scalars['DateTime']['output']>;
  createdAt: Scalars['DateTime']['output'];
  eventId: Scalars['UUID']['output'];
  expiresAt: Scalars['DateTime']['output'];
  fraudStatus: FraudStatus;
  id: Scalars['UUID']['output'];
  items: Array<OrderItem>;
  paidAt?: Maybe<Scalars['DateTime']['output']>;
  payment?: Maybe<Payment>;
  remainingSeconds: Scalars['Int']['output'];
  status: OrderStatus;
  totalCents: Scalars['Int']['output'];
};

export type Payment = {
  __typename?: 'Payment';
  amountCents: Scalars['Int']['output'];
  cardBrand?: Maybe<Scalars['String']['output']>;
  cardLast4?: Maybe<Scalars['String']['output']>;
  createdAt: Scalars['DateTime']['output'];
  externalId?: Maybe<Scalars['String']['output']>;
  failureReason?: Maybe<Scalars['String']['output']>;
  id: Scalars['UUID']['output'];
  method: PaymentMethod;
  orderId: Scalars['UUID']['output'];
  pixCopyPaste?: Maybe<Scalars['String']['output']>;
  pixQrPayload?: Maybe<Scalars['String']['output']>;
  status: PaymentStatus;
  updatedAt: Scalars['DateTime']['output'];
};

export enum PaymentMethod {
  Card = 'CARD',
  Pix = 'PIX'
}

export enum PaymentStatus {
  Approved = 'APPROVED',
  Failed = 'FAILED',
  Pending = 'PENDING',
  Refunded = 'REFUNDED'
}

export enum PricingTier {
  Full = 'FULL',
  Half = 'HALF'
}

export type Query = {
  __typename?: 'Query';
  downloadEventCheckinBundle: EventCheckinBundle;
  event?: Maybe<Event>;
  eventById?: Maybe<Event>;
  eventCheckinConflicts: Array<CheckinConflictAlert>;
  eventOrders: Array<OrganizerOrder>;
  events: EventConnection;
  health: HealthStatus;
  me: AuthUser;
  myActiveReservation?: Maybe<Order>;
  myEvents: EventConnection;
  myOrders: Array<Order>;
  myTickets: Array<Ticket>;
  order?: Maybe<Order>;
  orderPayment?: Maybe<Payment>;
  queueAnnouncements: Array<QueueAnnouncement>;
  queueStatus: QueueStatus;
};


export type QueryDownloadEventCheckinBundleArgs = {
  eventId: Scalars['UUID']['input'];
};


export type QueryEventArgs = {
  slug: Scalars['String']['input'];
};


export type QueryEventByIdArgs = {
  id: Scalars['UUID']['input'];
};


export type QueryEventCheckinConflictsArgs = {
  eventId: Scalars['UUID']['input'];
};


export type QueryEventOrdersArgs = {
  eventId: Scalars['UUID']['input'];
};


export type QueryEventsArgs = {
  filter?: InputMaybe<EventsFilterInput>;
  limit?: InputMaybe<Scalars['Int']['input']>;
  page?: InputMaybe<Scalars['Int']['input']>;
};


export type QueryMyActiveReservationArgs = {
  eventId: Scalars['UUID']['input'];
};


export type QueryMyEventsArgs = {
  limit?: InputMaybe<Scalars['Int']['input']>;
  page?: InputMaybe<Scalars['Int']['input']>;
};


export type QueryOrderArgs = {
  id: Scalars['UUID']['input'];
};


export type QueryOrderPaymentArgs = {
  orderId: Scalars['UUID']['input'];
};


export type QueryQueueAnnouncementsArgs = {
  eventId: Scalars['UUID']['input'];
};


export type QueryQueueStatusArgs = {
  eventId: Scalars['UUID']['input'];
};

export type QueueAnnouncement = {
  __typename?: 'QueueAnnouncement';
  authorId: Scalars['UUID']['output'];
  createdAt: Scalars['DateTime']['output'];
  eventId: Scalars['UUID']['output'];
  id: Scalars['UUID']['output'];
  message: Scalars['String']['output'];
};

export enum QueuePhase {
  Admitted = 'ADMITTED',
  InQueue = 'IN_QUEUE',
  NotJoined = 'NOT_JOINED',
  WaitingRoom = 'WAITING_ROOM'
}

export type QueueStatus = {
  __typename?: 'QueueStatus';
  announcements: Array<QueueAnnouncement>;
  etaSeconds?: Maybe<Scalars['Int']['output']>;
  eventId: Scalars['UUID']['output'];
  phase: QueuePhase;
  position?: Maybe<Scalars['Int']['output']>;
  queuePassToken?: Maybe<Scalars['String']['output']>;
  totalInQueue: Scalars['Int']['output'];
  userId: Scalars['UUID']['output'];
};

export type RefreshSessionInput = {
  refreshToken?: InputMaybe<Scalars['String']['input']>;
};

export type RegisterInput = {
  cpf: Scalars['String']['input'];
  email: Scalars['String']['input'];
  name: Scalars['String']['input'];
  password: Scalars['String']['input'];
  role?: InputMaybe<UserRole>;
};

export type ReserveTicketItemInput = {
  pricingTier: PricingTier;
  seatId?: InputMaybe<Scalars['UUID']['input']>;
  sectorId: Scalars['UUID']['input'];
};

export type ReserveTicketsInput = {
  eventId: Scalars['UUID']['input'];
  items: Array<ReserveTicketItemInput>;
};

export type Seat = {
  __typename?: 'Seat';
  code: Scalars['String']['output'];
  colNumber: Scalars['Int']['output'];
  id: Scalars['UUID']['output'];
  isBlocked: Scalars['Boolean']['output'];
  rowLabel: Scalars['String']['output'];
  sectorId: Scalars['UUID']['output'];
  status: SeatStatus;
};

export type SeatAvailabilityBatch = {
  __typename?: 'SeatAvailabilityBatch';
  eventId: Scalars['UUID']['output'];
  sectorId: Scalars['UUID']['output'];
  updatedAt: Scalars['DateTime']['output'];
  updates: Array<SeatAvailabilityUpdate>;
};

export type SeatAvailabilityUpdate = {
  __typename?: 'SeatAvailabilityUpdate';
  seatId: Scalars['UUID']['output'];
  status: Scalars['String']['output'];
};

export enum SeatStatus {
  Available = 'AVAILABLE',
  Blocked = 'BLOCKED',
  Reserved = 'RESERVED',
  Sold = 'SOLD'
}

export type Sector = {
  __typename?: 'Sector';
  availabilitySummary: SectorAvailabilitySummary;
  batches: Array<TicketBatch>;
  capacity: Scalars['Int']['output'];
  eventId: Scalars['UUID']['output'];
  gridConfig?: Maybe<GridConfig>;
  halfPriceQuota: Scalars['Int']['output'];
  halfPriceRatio: Scalars['Float']['output'];
  halfPriceReservedCount: Scalars['Int']['output'];
  halfPriceSoldCount: Scalars['Int']['output'];
  id: Scalars['UUID']['output'];
  kind: SectorKind;
  name: Scalars['String']['output'];
  seats: Array<Seat>;
  svgShape: SvgShape;
};

export enum SectorAvailabilityStatus {
  Available = 'AVAILABLE',
  Low = 'LOW',
  SoldOut = 'SOLD_OUT'
}

export type SectorAvailabilitySummary = {
  __typename?: 'SectorAvailabilitySummary';
  availableCount: Scalars['Int']['output'];
  halfPriceAvailableCount: Scalars['Int']['output'];
  halfPriceQuota: Scalars['Int']['output'];
  reservedCount: Scalars['Int']['output'];
  soldCount: Scalars['Int']['output'];
  status: SectorAvailabilityStatus;
  totalCapacity: Scalars['Int']['output'];
};

export enum SectorKind {
  GeneralAdmission = 'GENERAL_ADMISSION',
  Seated = 'SEATED'
}

export type StartCheckoutInput = {
  cardBrand?: InputMaybe<Scalars['String']['input']>;
  cardHolderName?: InputMaybe<Scalars['String']['input']>;
  cardLast4?: InputMaybe<Scalars['String']['input']>;
  method: PaymentMethod;
  orderId: Scalars['UUID']['input'];
  simulateFailure?: InputMaybe<Scalars['Boolean']['input']>;
};

export type Subscription = {
  __typename?: 'Subscription';
  _empty?: Maybe<Scalars['Boolean']['output']>;
  checkinConflictAlert: CheckinConflictAlert;
  organizerLiveMetrics: OrganizerLiveMetrics;
  queueStatus: QueueStatus;
  seatAvailabilityUpdated: SeatAvailabilityBatch;
};


export type SubscriptionCheckinConflictAlertArgs = {
  eventId: Scalars['UUID']['input'];
};


export type SubscriptionOrganizerLiveMetricsArgs = {
  eventId: Scalars['UUID']['input'];
};


export type SubscriptionQueueStatusArgs = {
  eventId: Scalars['UUID']['input'];
};


export type SubscriptionSeatAvailabilityUpdatedArgs = {
  eventId: Scalars['UUID']['input'];
  sectorId: Scalars['UUID']['input'];
};

export type SvgShape = {
  __typename?: 'SvgShape';
  height?: Maybe<Scalars['Float']['output']>;
  kind: SvgShapeKind;
  labelX?: Maybe<Scalars['Float']['output']>;
  labelY?: Maybe<Scalars['Float']['output']>;
  points?: Maybe<Scalars['String']['output']>;
  width?: Maybe<Scalars['Float']['output']>;
  x?: Maybe<Scalars['Float']['output']>;
  y?: Maybe<Scalars['Float']['output']>;
};

export type SvgShapeInput = {
  height?: InputMaybe<Scalars['Float']['input']>;
  kind: SvgShapeKind;
  labelX?: InputMaybe<Scalars['Float']['input']>;
  labelY?: InputMaybe<Scalars['Float']['input']>;
  points?: InputMaybe<Scalars['String']['input']>;
  width?: InputMaybe<Scalars['Float']['input']>;
  x?: InputMaybe<Scalars['Float']['input']>;
  y?: InputMaybe<Scalars['Float']['input']>;
};

export enum SvgShapeKind {
  Polygon = 'POLYGON',
  Rect = 'RECT'
}

export type SyncOfflineCheckinResult = {
  __typename?: 'SyncOfflineCheckinResult';
  clientScanId: Scalars['String']['output'];
  result: CheckinResult;
  ticketId: Scalars['UUID']['output'];
  wasDuplicate: Scalars['Boolean']['output'];
};

export type SyncOfflineCheckinsPayload = {
  __typename?: 'SyncOfflineCheckinsPayload';
  conflicts: Array<CheckinConflictAlert>;
  deltaTickets: Array<CheckinBundleTicket>;
  nextCursor: Scalars['DateTime']['output'];
  results: Array<SyncOfflineCheckinResult>;
  syncedCount: Scalars['Int']['output'];
};

export type Ticket = {
  __typename?: 'Ticket';
  checkedInAt?: Maybe<Scalars['DateTime']['output']>;
  checkedInGate?: Maybe<Scalars['String']['output']>;
  createdAt: Scalars['DateTime']['output'];
  eventId: Scalars['UUID']['output'];
  eventStartsAt: Scalars['DateTime']['output'];
  eventTitle: Scalars['String']['output'];
  eventVenueName: Scalars['String']['output'];
  id: Scalars['UUID']['output'];
  orderItemId: Scalars['UUID']['output'];
  ownerId: Scalars['UUID']['output'];
  ownerName: Scalars['String']['output'];
  pricingTier: PricingTier;
  seatCode?: Maybe<Scalars['String']['output']>;
  seatId?: Maybe<Scalars['UUID']['output']>;
  sectorId: Scalars['UUID']['output'];
  sectorName: Scalars['String']['output'];
  status: TicketStatus;
  totpSecret?: Maybe<Scalars['String']['output']>;
  transferCutoffHours?: Maybe<Scalars['Int']['output']>;
  transferVersion: Scalars['Int']['output'];
};

export type TicketBatch = {
  __typename?: 'TicketBatch';
  capacity: Scalars['Int']['output'];
  endsAt?: Maybe<Scalars['DateTime']['output']>;
  id: Scalars['UUID']['output'];
  name: Scalars['String']['output'];
  priceCents: Scalars['Int']['output'];
  reservedCount: Scalars['Int']['output'];
  sectorId: Scalars['UUID']['output'];
  soldCount: Scalars['Int']['output'];
  sortOrder: Scalars['Int']['output'];
  startsAt?: Maybe<Scalars['DateTime']['output']>;
  status: TicketBatchStatus;
};

export enum TicketBatchStatus {
  Active = 'ACTIVE',
  Closed = 'CLOSED',
  Scheduled = 'SCHEDULED',
  SoldOut = 'SOLD_OUT'
}

export enum TicketStatus {
  Active = 'ACTIVE',
  Cancelled = 'CANCELLED',
  CheckedIn = 'CHECKED_IN',
  ConflictFlagged = 'CONFLICT_FLAGGED'
}

export type TransferTicketInput = {
  recipientCpf?: InputMaybe<Scalars['String']['input']>;
  recipientEmail?: InputMaybe<Scalars['String']['input']>;
  ticketId: Scalars['UUID']['input'];
};

export type UpdateEventInput = {
  coverImageKey?: InputMaybe<Scalars['String']['input']>;
  description?: InputMaybe<Scalars['String']['input']>;
  mapLayout?: InputMaybe<MapLayoutInput>;
  maxConcurrentBuyers?: InputMaybe<Scalars['Int']['input']>;
  maxTicketsPerCpf?: InputMaybe<Scalars['Int']['input']>;
  reservationTtlSeconds?: InputMaybe<Scalars['Int']['input']>;
  salesOpenAt?: InputMaybe<Scalars['DateTime']['input']>;
  slug?: InputMaybe<Scalars['String']['input']>;
  startsAt?: InputMaybe<Scalars['DateTime']['input']>;
  title?: InputMaybe<Scalars['String']['input']>;
  transferCutoffHours?: InputMaybe<Scalars['Int']['input']>;
  venueName?: InputMaybe<Scalars['String']['input']>;
};

export type UpdateSectorInput = {
  capacity?: InputMaybe<Scalars['Int']['input']>;
  halfPriceRatio?: InputMaybe<Scalars['Float']['input']>;
  name?: InputMaybe<Scalars['String']['input']>;
  svgShape?: InputMaybe<SvgShapeInput>;
};

export type UpdateTicketBatchInput = {
  capacity?: InputMaybe<Scalars['Int']['input']>;
  endsAt?: InputMaybe<Scalars['DateTime']['input']>;
  name?: InputMaybe<Scalars['String']['input']>;
  priceCents?: InputMaybe<Scalars['Int']['input']>;
  sortOrder?: InputMaybe<Scalars['Int']['input']>;
  startsAt?: InputMaybe<Scalars['DateTime']['input']>;
};

export enum UserRole {
  Buyer = 'BUYER',
  Organizer = 'ORGANIZER',
  Staff = 'STAFF'
}

export type ValidateTicketOnlinePayload = {
  __typename?: 'ValidateTicketOnlinePayload';
  checkedInAt?: Maybe<Scalars['DateTime']['output']>;
  checkedInGate?: Maybe<Scalars['String']['output']>;
  color: CheckinFeedbackColor;
  message: Scalars['String']['output'];
  ownerName?: Maybe<Scalars['String']['output']>;
  pricingTier?: Maybe<PricingTier>;
  result: CheckinResult;
  sectorName?: Maybe<Scalars['String']['output']>;
  ticketId?: Maybe<Scalars['UUID']['output']>;
};

export type AuthUserFieldsFragment = { __typename?: 'AuthUser', id: string, name: string, email: string, cpfMasked: string, role: UserRole, createdAt: string };

export type RegisterMutationVariables = Exact<{
  input: RegisterInput;
}>;


export type RegisterMutation = { __typename?: 'Mutation', register: { __typename?: 'AuthPayload', accessToken: string, refreshToken: string, user: { __typename?: 'AuthUser', id: string, name: string, email: string, cpfMasked: string, role: UserRole, createdAt: string } } };

export type LoginMutationVariables = Exact<{
  input: LoginInput;
}>;


export type LoginMutation = { __typename?: 'Mutation', login: { __typename?: 'AuthPayload', accessToken: string, refreshToken: string, user: { __typename?: 'AuthUser', id: string, name: string, email: string, cpfMasked: string, role: UserRole, createdAt: string } } };

export type RefreshSessionMutationVariables = Exact<{
  input?: InputMaybe<RefreshSessionInput>;
}>;


export type RefreshSessionMutation = { __typename?: 'Mutation', refreshSession: { __typename?: 'AuthPayload', accessToken: string, refreshToken: string, user: { __typename?: 'AuthUser', id: string, name: string, email: string, cpfMasked: string, role: UserRole, createdAt: string } } };

export type LogoutMutationVariables = Exact<{
  input?: InputMaybe<LogoutInput>;
}>;


export type LogoutMutation = { __typename?: 'Mutation', logout: boolean };

export type CreateEventMutationVariables = Exact<{
  input: CreateEventInput;
}>;


export type CreateEventMutation = { __typename?: 'Mutation', createEvent: { __typename?: 'Event', id: string, title: string, slug: string, status: EventStatus } };

export type UpdateEventMutationVariables = Exact<{
  id: Scalars['UUID']['input'];
  input: UpdateEventInput;
}>;


export type UpdateEventMutation = { __typename?: 'Mutation', updateEvent: { __typename?: 'Event', id: string, title: string, slug: string, status: EventStatus, coverImageKey?: string | null, coverImageUrl?: string | null } };

export type PublishEventMutationVariables = Exact<{
  id: Scalars['UUID']['input'];
}>;


export type PublishEventMutation = { __typename?: 'Mutation', publishEvent: { __typename?: 'Event', id: string, status: EventStatus } };

export type CreateSectorMutationVariables = Exact<{
  input: CreateSectorInput;
}>;


export type CreateSectorMutation = { __typename?: 'Mutation', createSector: { __typename?: 'Sector', id: string, name: string, kind: SectorKind, capacity: number, halfPriceQuota: number } };

export type UpdateSectorMutationVariables = Exact<{
  id: Scalars['UUID']['input'];
  input: UpdateSectorInput;
}>;


export type UpdateSectorMutation = { __typename?: 'Mutation', updateSector: { __typename?: 'Sector', id: string, name: string, capacity: number, halfPriceQuota: number } };

export type DeleteSectorMutationVariables = Exact<{
  id: Scalars['UUID']['input'];
}>;


export type DeleteSectorMutation = { __typename?: 'Mutation', deleteSector: boolean };

export type GenerateSectorSeatsMutationVariables = Exact<{
  sectorId: Scalars['UUID']['input'];
  gridConfig: GridConfigInput;
}>;


export type GenerateSectorSeatsMutation = { __typename?: 'Mutation', generateSectorSeats: { __typename?: 'Sector', id: string, capacity: number, halfPriceQuota: number, gridConfig?: { __typename?: 'GridConfig', rows: Array<string>, cols: number, aisleAfterCols: Array<number>, aisleAfterRows: Array<string>, blockedCodes: Array<string> } | null } };

export type CreateTicketBatchMutationVariables = Exact<{
  input: CreateTicketBatchInput;
}>;


export type CreateTicketBatchMutation = { __typename?: 'Mutation', createTicketBatch: { __typename?: 'TicketBatch', id: string, name: string, sortOrder: number, priceCents: number, capacity: number, status: TicketBatchStatus } };

export type UpdateTicketBatchMutationVariables = Exact<{
  id: Scalars['UUID']['input'];
  input: UpdateTicketBatchInput;
}>;


export type UpdateTicketBatchMutation = { __typename?: 'Mutation', updateTicketBatch: { __typename?: 'TicketBatch', id: string, name: string, sortOrder: number, priceCents: number, capacity: number, status: TicketBatchStatus } };

export type DeleteTicketBatchMutationVariables = Exact<{
  id: Scalars['UUID']['input'];
}>;


export type DeleteTicketBatchMutation = { __typename?: 'Mutation', deleteTicketBatch: boolean };

export type ValidateTicketOnlineMutationVariables = Exact<{
  eventId: Scalars['UUID']['input'];
  gateSectorId: Scalars['UUID']['input'];
  gateName: Scalars['String']['input'];
  qrPayload: Scalars['String']['input'];
  clientScanId?: InputMaybe<Scalars['String']['input']>;
}>;


export type ValidateTicketOnlineMutation = { __typename?: 'Mutation', validateTicketOnline: { __typename?: 'ValidateTicketOnlinePayload', result: CheckinResult, color: CheckinFeedbackColor, message: string, ticketId?: string | null, ownerName?: string | null, sectorName?: string | null, pricingTier?: PricingTier | null, checkedInAt?: string | null, checkedInGate?: string | null } };

export type SyncOfflineCheckinsMutationVariables = Exact<{
  eventId: Scalars['UUID']['input'];
  sinceCursor?: InputMaybe<Scalars['DateTime']['input']>;
  scans: Array<OfflineCheckinScanInput> | OfflineCheckinScanInput;
}>;


export type SyncOfflineCheckinsMutation = { __typename?: 'Mutation', syncOfflineCheckins: { __typename?: 'SyncOfflineCheckinsPayload', syncedCount: number, nextCursor: string, results: Array<{ __typename?: 'SyncOfflineCheckinResult', clientScanId: string, ticketId: string, result: CheckinResult, wasDuplicate: boolean }>, conflicts: Array<{ __typename?: 'CheckinConflictAlert', id: string, eventId: string, ticketId: string, firstGate: string, firstScannedAt: string, secondGate: string, secondScannedAt: string, detectedAt: string }>, deltaTickets: Array<{ __typename?: 'CheckinBundleTicket', ticketId: string, eventId: string, sectorId: string, sectorName: string, seatId?: string | null, ownerName: string, pricingTier: PricingTier, status: TicketStatus, totpSecret: string, transferVersion: number, checkedInAt?: string | null, checkedInGate?: string | null }> } };

export type StartCheckoutMutationVariables = Exact<{
  input: StartCheckoutInput;
}>;


export type StartCheckoutMutation = { __typename?: 'Mutation', startCheckout: { __typename?: 'Payment', id: string, orderId: string, method: PaymentMethod, status: PaymentStatus, amountCents: number, externalId?: string | null, failureReason?: string | null, pixCopyPaste?: string | null, pixQrPayload?: string | null, cardLast4?: string | null, cardBrand?: string | null, createdAt: string, updatedAt: string } };

export type CancelAndRefundOrderMutationVariables = Exact<{
  input: CancelAndRefundOrderInput;
}>;


export type CancelAndRefundOrderMutation = { __typename?: 'Mutation', cancelAndRefundOrder: { __typename?: 'Order', id: string, eventId: string, buyerId: string, status: OrderStatus, fraudStatus: FraudStatus, totalCents: number, expiresAt: string, remainingSeconds: number, paidAt?: string | null, cancelledAt?: string | null, createdAt: string, items: Array<{ __typename?: 'OrderItem', id: string, orderId: string, sectorId: string, batchId: string, seatId?: string | null, pricingTier: PricingTier, unitPriceCents: number, status: OrderItemStatus }> } };

export type ReserveTicketsMutationVariables = Exact<{
  input: ReserveTicketsInput;
}>;


export type ReserveTicketsMutation = { __typename?: 'Mutation', reserveTickets: { __typename?: 'Order', id: string, eventId: string, buyerId: string, status: OrderStatus, fraudStatus: FraudStatus, totalCents: number, expiresAt: string, remainingSeconds: number, paidAt?: string | null, cancelledAt?: string | null, createdAt: string, items: Array<{ __typename?: 'OrderItem', id: string, orderId: string, sectorId: string, batchId: string, seatId?: string | null, pricingTier: PricingTier, unitPriceCents: number, status: OrderItemStatus }> } };

export type CancelReservationMutationVariables = Exact<{
  orderId: Scalars['UUID']['input'];
}>;


export type CancelReservationMutation = { __typename?: 'Mutation', cancelReservation: { __typename?: 'Order', id: string, eventId: string, buyerId: string, status: OrderStatus, fraudStatus: FraudStatus, totalCents: number, expiresAt: string, remainingSeconds: number, paidAt?: string | null, cancelledAt?: string | null, createdAt: string, items: Array<{ __typename?: 'OrderItem', id: string, orderId: string, sectorId: string, batchId: string, seatId?: string | null, pricingTier: PricingTier, unitPriceCents: number, status: OrderItemStatus }> } };

export type EventsQueryVariables = Exact<{
  filter?: InputMaybe<EventsFilterInput>;
  page?: InputMaybe<Scalars['Int']['input']>;
  limit?: InputMaybe<Scalars['Int']['input']>;
}>;


export type EventsQuery = { __typename?: 'Query', events: { __typename?: 'EventConnection', total: number, page: number, limit: number, totalPages: number, items: Array<{ __typename?: 'Event', id: string, title: string, slug: string, venueName: string, status: EventStatus, coverImageUrl?: string | null, salesOpenAt: string, startsAt: string, sectors: Array<{ __typename?: 'Sector', id: string, name: string, kind: SectorKind, capacity: number, availabilitySummary: { __typename?: 'SectorAvailabilitySummary', availableCount: number, status: SectorAvailabilityStatus }, batches: Array<{ __typename?: 'TicketBatch', id: string, name: string, sortOrder: number, priceCents: number, status: TicketBatchStatus }> }> }> } };

export type EventBySlugQueryVariables = Exact<{
  slug: Scalars['String']['input'];
}>;


export type EventBySlugQuery = { __typename?: 'Query', event?: { __typename?: 'Event', id: string, organizerId: string, title: string, slug: string, description?: string | null, venueName: string, status: EventStatus, coverImageKey?: string | null, coverImageUrl?: string | null, salesOpenAt: string, startsAt: string, maxTicketsPerCpf: number, transferCutoffHours: number, reservationTtlSeconds: number, maxConcurrentBuyers: number, mapLayout: { __typename?: 'MapLayout', width: number, height: number, stageLabel?: string | null, stageRect?: { __typename?: 'MapRect', x: number, y: number, width: number, height: number } | null }, sectors: Array<{ __typename?: 'Sector', id: string, eventId: string, name: string, kind: SectorKind, capacity: number, halfPriceRatio: number, halfPriceQuota: number, halfPriceReservedCount: number, halfPriceSoldCount: number, svgShape: { __typename?: 'SvgShape', kind: SvgShapeKind, x?: number | null, y?: number | null, width?: number | null, height?: number | null, points?: string | null, labelX?: number | null, labelY?: number | null }, gridConfig?: { __typename?: 'GridConfig', rows: Array<string>, cols: number, aisleAfterCols: Array<number>, aisleAfterRows: Array<string>, blockedCodes: Array<string> } | null, availabilitySummary: { __typename?: 'SectorAvailabilitySummary', totalCapacity: number, availableCount: number, reservedCount: number, soldCount: number, halfPriceQuota: number, halfPriceAvailableCount: number, status: SectorAvailabilityStatus }, batches: Array<{ __typename?: 'TicketBatch', id: string, sectorId: string, name: string, sortOrder: number, priceCents: number, capacity: number, reservedCount: number, soldCount: number, status: TicketBatchStatus, startsAt?: string | null, endsAt?: string | null }>, seats: Array<{ __typename?: 'Seat', id: string, sectorId: string, rowLabel: string, colNumber: number, code: string, status: SeatStatus, isBlocked: boolean }> }> } | null };

export type EventByIdQueryVariables = Exact<{
  id: Scalars['UUID']['input'];
}>;


export type EventByIdQuery = { __typename?: 'Query', eventById?: { __typename?: 'Event', id: string, organizerId: string, title: string, slug: string, description?: string | null, venueName: string, status: EventStatus, coverImageKey?: string | null, coverImageUrl?: string | null, salesOpenAt: string, startsAt: string, maxTicketsPerCpf: number, transferCutoffHours: number, reservationTtlSeconds: number, maxConcurrentBuyers: number, mapLayout: { __typename?: 'MapLayout', width: number, height: number, stageLabel?: string | null, stageRect?: { __typename?: 'MapRect', x: number, y: number, width: number, height: number } | null }, sectors: Array<{ __typename?: 'Sector', id: string, eventId: string, name: string, kind: SectorKind, capacity: number, halfPriceRatio: number, halfPriceQuota: number, halfPriceReservedCount: number, halfPriceSoldCount: number, svgShape: { __typename?: 'SvgShape', kind: SvgShapeKind, x?: number | null, y?: number | null, width?: number | null, height?: number | null, points?: string | null, labelX?: number | null, labelY?: number | null }, gridConfig?: { __typename?: 'GridConfig', rows: Array<string>, cols: number, aisleAfterCols: Array<number>, aisleAfterRows: Array<string>, blockedCodes: Array<string> } | null, availabilitySummary: { __typename?: 'SectorAvailabilitySummary', totalCapacity: number, availableCount: number, reservedCount: number, soldCount: number, halfPriceQuota: number, halfPriceAvailableCount: number, status: SectorAvailabilityStatus }, batches: Array<{ __typename?: 'TicketBatch', id: string, sectorId: string, name: string, sortOrder: number, priceCents: number, capacity: number, reservedCount: number, soldCount: number, status: TicketBatchStatus, startsAt?: string | null, endsAt?: string | null }>, seats: Array<{ __typename?: 'Seat', id: string, sectorId: string, rowLabel: string, colNumber: number, code: string, status: SeatStatus, isBlocked: boolean }> }> } | null };

export type MyEventsQueryVariables = Exact<{
  page?: InputMaybe<Scalars['Int']['input']>;
  limit?: InputMaybe<Scalars['Int']['input']>;
}>;


export type MyEventsQuery = { __typename?: 'Query', myEvents: { __typename?: 'EventConnection', total: number, page: number, limit: number, totalPages: number, items: Array<{ __typename?: 'Event', id: string, title: string, slug: string, venueName: string, status: EventStatus, coverImageUrl?: string | null, salesOpenAt: string, startsAt: string, sectors: Array<{ __typename?: 'Sector', id: string, name: string, kind: SectorKind, capacity: number }> }> } };

export type DownloadEventCheckinBundleQueryVariables = Exact<{
  eventId: Scalars['UUID']['input'];
}>;


export type DownloadEventCheckinBundleQuery = { __typename?: 'Query', downloadEventCheckinBundle: { __typename?: 'EventCheckinBundle', eventId: string, eventTitle: string, generatedAt: string, tickets: Array<{ __typename?: 'CheckinBundleTicket', ticketId: string, eventId: string, sectorId: string, sectorName: string, seatId?: string | null, ownerName: string, pricingTier: PricingTier, status: TicketStatus, totpSecret: string, transferVersion: number, checkedInAt?: string | null, checkedInGate?: string | null }> } };

export type EventCheckinConflictsQueryVariables = Exact<{
  eventId: Scalars['UUID']['input'];
}>;


export type EventCheckinConflictsQuery = { __typename?: 'Query', eventCheckinConflicts: Array<{ __typename?: 'CheckinConflictAlert', id: string, eventId: string, ticketId: string, firstGate: string, firstScannedAt: string, secondGate: string, secondScannedAt: string, detectedAt: string }> };

export type HealthCheckQueryVariables = Exact<{ [key: string]: never; }>;


export type HealthCheckQuery = { __typename?: 'Query', health: { __typename?: 'HealthStatus', status: string, service: string, timestamp: string } };

export type MeQueryVariables = Exact<{ [key: string]: never; }>;


export type MeQuery = { __typename?: 'Query', me: { __typename?: 'AuthUser', id: string, name: string, email: string, cpfMasked: string, role: UserRole, createdAt: string } };

export type PaymentFieldsFragment = { __typename?: 'Payment', id: string, orderId: string, method: PaymentMethod, status: PaymentStatus, amountCents: number, externalId?: string | null, failureReason?: string | null, pixCopyPaste?: string | null, pixQrPayload?: string | null, cardLast4?: string | null, cardBrand?: string | null, createdAt: string, updatedAt: string };

export type TicketFieldsFragment = { __typename?: 'Ticket', id: string, orderItemId: string, eventId: string, sectorId: string, seatId?: string | null, ownerId: string, ownerName: string, pricingTier: PricingTier, status: TicketStatus, transferVersion: number, checkedInAt?: string | null, checkedInGate?: string | null, createdAt: string, eventTitle: string, eventVenueName: string, eventStartsAt: string, sectorName: string, seatCode?: string | null };

export type OrderPaymentQueryVariables = Exact<{
  orderId: Scalars['UUID']['input'];
}>;


export type OrderPaymentQuery = { __typename?: 'Query', orderPayment?: { __typename?: 'Payment', id: string, orderId: string, method: PaymentMethod, status: PaymentStatus, amountCents: number, externalId?: string | null, failureReason?: string | null, pixCopyPaste?: string | null, pixQrPayload?: string | null, cardLast4?: string | null, cardBrand?: string | null, createdAt: string, updatedAt: string } | null };

export type MyOrdersQueryVariables = Exact<{ [key: string]: never; }>;


export type MyOrdersQuery = { __typename?: 'Query', myOrders: Array<{ __typename?: 'Order', id: string, eventId: string, buyerId: string, status: OrderStatus, fraudStatus: FraudStatus, totalCents: number, expiresAt: string, remainingSeconds: number, paidAt?: string | null, cancelledAt?: string | null, createdAt: string, payment?: { __typename?: 'Payment', id: string, orderId: string, method: PaymentMethod, status: PaymentStatus, amountCents: number, externalId?: string | null, failureReason?: string | null, pixCopyPaste?: string | null, pixQrPayload?: string | null, cardLast4?: string | null, cardBrand?: string | null, createdAt: string, updatedAt: string } | null, items: Array<{ __typename?: 'OrderItem', id: string, orderId: string, sectorId: string, batchId: string, seatId?: string | null, pricingTier: PricingTier, unitPriceCents: number, status: OrderItemStatus }> }> };

export type MyTicketsQueryVariables = Exact<{ [key: string]: never; }>;


export type MyTicketsQuery = { __typename?: 'Query', myTickets: Array<{ __typename?: 'Ticket', id: string, orderItemId: string, eventId: string, sectorId: string, seatId?: string | null, ownerId: string, ownerName: string, pricingTier: PricingTier, status: TicketStatus, transferVersion: number, checkedInAt?: string | null, checkedInGate?: string | null, createdAt: string, eventTitle: string, eventVenueName: string, eventStartsAt: string, sectorName: string, seatCode?: string | null }> };

export type EventOrdersQueryVariables = Exact<{
  eventId: Scalars['UUID']['input'];
}>;


export type EventOrdersQuery = { __typename?: 'Query', eventOrders: Array<{ __typename?: 'OrganizerOrder', id: string, eventId: string, buyerId: string, buyerName: string, buyerCpfMasked: string, status: OrderStatus, fraudStatus: FraudStatus, totalCents: number, expiresAt: string, remainingSeconds: number, paidAt?: string | null, cancelledAt?: string | null, createdAt: string, items: Array<{ __typename?: 'OrderItem', id: string, orderId: string, sectorId: string, batchId: string, seatId?: string | null, pricingTier: PricingTier, unitPriceCents: number, status: OrderItemStatus }>, payment?: { __typename?: 'Payment', id: string, orderId: string, method: PaymentMethod, status: PaymentStatus, amountCents: number, externalId?: string | null, failureReason?: string | null, pixCopyPaste?: string | null, pixQrPayload?: string | null, cardLast4?: string | null, cardBrand?: string | null, createdAt: string, updatedAt: string } | null }> };

export type OrderItemFieldsFragment = { __typename?: 'OrderItem', id: string, orderId: string, sectorId: string, batchId: string, seatId?: string | null, pricingTier: PricingTier, unitPriceCents: number, status: OrderItemStatus };

export type OrderFieldsFragment = { __typename?: 'Order', id: string, eventId: string, buyerId: string, status: OrderStatus, fraudStatus: FraudStatus, totalCents: number, expiresAt: string, remainingSeconds: number, paidAt?: string | null, cancelledAt?: string | null, createdAt: string, items: Array<{ __typename?: 'OrderItem', id: string, orderId: string, sectorId: string, batchId: string, seatId?: string | null, pricingTier: PricingTier, unitPriceCents: number, status: OrderItemStatus }> };

export type MyActiveReservationQueryVariables = Exact<{
  eventId: Scalars['UUID']['input'];
}>;


export type MyActiveReservationQuery = { __typename?: 'Query', myActiveReservation?: { __typename?: 'Order', id: string, eventId: string, buyerId: string, status: OrderStatus, fraudStatus: FraudStatus, totalCents: number, expiresAt: string, remainingSeconds: number, paidAt?: string | null, cancelledAt?: string | null, createdAt: string, items: Array<{ __typename?: 'OrderItem', id: string, orderId: string, sectorId: string, batchId: string, seatId?: string | null, pricingTier: PricingTier, unitPriceCents: number, status: OrderItemStatus }> } | null };

export type OrderByIdQueryVariables = Exact<{
  id: Scalars['UUID']['input'];
}>;


export type OrderByIdQuery = { __typename?: 'Query', order?: { __typename?: 'Order', id: string, eventId: string, buyerId: string, status: OrderStatus, fraudStatus: FraudStatus, totalCents: number, expiresAt: string, remainingSeconds: number, paidAt?: string | null, cancelledAt?: string | null, createdAt: string, items: Array<{ __typename?: 'OrderItem', id: string, orderId: string, sectorId: string, batchId: string, seatId?: string | null, pricingTier: PricingTier, unitPriceCents: number, status: OrderItemStatus }> } | null };

export type CheckinConflictAlertSubscriptionVariables = Exact<{
  eventId: Scalars['UUID']['input'];
}>;


export type CheckinConflictAlertSubscription = { __typename?: 'Subscription', checkinConflictAlert: { __typename?: 'CheckinConflictAlert', id: string, eventId: string, ticketId: string, firstGate: string, firstScannedAt: string, secondGate: string, secondScannedAt: string, detectedAt: string } };

export const AuthUserFieldsFragmentDoc = {"kind":"Document","definitions":[{"kind":"FragmentDefinition","name":{"kind":"Name","value":"AuthUserFields"},"typeCondition":{"kind":"NamedType","name":{"kind":"Name","value":"AuthUser"}},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"name"}},{"kind":"Field","name":{"kind":"Name","value":"email"}},{"kind":"Field","name":{"kind":"Name","value":"cpfMasked"}},{"kind":"Field","name":{"kind":"Name","value":"role"}},{"kind":"Field","name":{"kind":"Name","value":"createdAt"}}]}}]} as unknown as DocumentNode<AuthUserFieldsFragment, unknown>;
export const PaymentFieldsFragmentDoc = {"kind":"Document","definitions":[{"kind":"FragmentDefinition","name":{"kind":"Name","value":"PaymentFields"},"typeCondition":{"kind":"NamedType","name":{"kind":"Name","value":"Payment"}},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"orderId"}},{"kind":"Field","name":{"kind":"Name","value":"method"}},{"kind":"Field","name":{"kind":"Name","value":"status"}},{"kind":"Field","name":{"kind":"Name","value":"amountCents"}},{"kind":"Field","name":{"kind":"Name","value":"externalId"}},{"kind":"Field","name":{"kind":"Name","value":"failureReason"}},{"kind":"Field","name":{"kind":"Name","value":"pixCopyPaste"}},{"kind":"Field","name":{"kind":"Name","value":"pixQrPayload"}},{"kind":"Field","name":{"kind":"Name","value":"cardLast4"}},{"kind":"Field","name":{"kind":"Name","value":"cardBrand"}},{"kind":"Field","name":{"kind":"Name","value":"createdAt"}},{"kind":"Field","name":{"kind":"Name","value":"updatedAt"}}]}}]} as unknown as DocumentNode<PaymentFieldsFragment, unknown>;
export const TicketFieldsFragmentDoc = {"kind":"Document","definitions":[{"kind":"FragmentDefinition","name":{"kind":"Name","value":"TicketFields"},"typeCondition":{"kind":"NamedType","name":{"kind":"Name","value":"Ticket"}},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"orderItemId"}},{"kind":"Field","name":{"kind":"Name","value":"eventId"}},{"kind":"Field","name":{"kind":"Name","value":"sectorId"}},{"kind":"Field","name":{"kind":"Name","value":"seatId"}},{"kind":"Field","name":{"kind":"Name","value":"ownerId"}},{"kind":"Field","name":{"kind":"Name","value":"ownerName"}},{"kind":"Field","name":{"kind":"Name","value":"pricingTier"}},{"kind":"Field","name":{"kind":"Name","value":"status"}},{"kind":"Field","name":{"kind":"Name","value":"transferVersion"}},{"kind":"Field","name":{"kind":"Name","value":"checkedInAt"}},{"kind":"Field","name":{"kind":"Name","value":"checkedInGate"}},{"kind":"Field","name":{"kind":"Name","value":"createdAt"}},{"kind":"Field","name":{"kind":"Name","value":"eventTitle"}},{"kind":"Field","name":{"kind":"Name","value":"eventVenueName"}},{"kind":"Field","name":{"kind":"Name","value":"eventStartsAt"}},{"kind":"Field","name":{"kind":"Name","value":"sectorName"}},{"kind":"Field","name":{"kind":"Name","value":"seatCode"}}]}}]} as unknown as DocumentNode<TicketFieldsFragment, unknown>;
export const OrderItemFieldsFragmentDoc = {"kind":"Document","definitions":[{"kind":"FragmentDefinition","name":{"kind":"Name","value":"OrderItemFields"},"typeCondition":{"kind":"NamedType","name":{"kind":"Name","value":"OrderItem"}},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"orderId"}},{"kind":"Field","name":{"kind":"Name","value":"sectorId"}},{"kind":"Field","name":{"kind":"Name","value":"batchId"}},{"kind":"Field","name":{"kind":"Name","value":"seatId"}},{"kind":"Field","name":{"kind":"Name","value":"pricingTier"}},{"kind":"Field","name":{"kind":"Name","value":"unitPriceCents"}},{"kind":"Field","name":{"kind":"Name","value":"status"}}]}}]} as unknown as DocumentNode<OrderItemFieldsFragment, unknown>;
export const OrderFieldsFragmentDoc = {"kind":"Document","definitions":[{"kind":"FragmentDefinition","name":{"kind":"Name","value":"OrderFields"},"typeCondition":{"kind":"NamedType","name":{"kind":"Name","value":"Order"}},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"eventId"}},{"kind":"Field","name":{"kind":"Name","value":"buyerId"}},{"kind":"Field","name":{"kind":"Name","value":"status"}},{"kind":"Field","name":{"kind":"Name","value":"fraudStatus"}},{"kind":"Field","name":{"kind":"Name","value":"totalCents"}},{"kind":"Field","name":{"kind":"Name","value":"expiresAt"}},{"kind":"Field","name":{"kind":"Name","value":"remainingSeconds"}},{"kind":"Field","name":{"kind":"Name","value":"paidAt"}},{"kind":"Field","name":{"kind":"Name","value":"cancelledAt"}},{"kind":"Field","name":{"kind":"Name","value":"createdAt"}},{"kind":"Field","name":{"kind":"Name","value":"items"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"FragmentSpread","name":{"kind":"Name","value":"OrderItemFields"}}]}}]}},{"kind":"FragmentDefinition","name":{"kind":"Name","value":"OrderItemFields"},"typeCondition":{"kind":"NamedType","name":{"kind":"Name","value":"OrderItem"}},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"orderId"}},{"kind":"Field","name":{"kind":"Name","value":"sectorId"}},{"kind":"Field","name":{"kind":"Name","value":"batchId"}},{"kind":"Field","name":{"kind":"Name","value":"seatId"}},{"kind":"Field","name":{"kind":"Name","value":"pricingTier"}},{"kind":"Field","name":{"kind":"Name","value":"unitPriceCents"}},{"kind":"Field","name":{"kind":"Name","value":"status"}}]}}]} as unknown as DocumentNode<OrderFieldsFragment, unknown>;
export const RegisterDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"mutation","name":{"kind":"Name","value":"Register"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"input"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"RegisterInput"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"register"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"input"},"value":{"kind":"Variable","name":{"kind":"Name","value":"input"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"user"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"FragmentSpread","name":{"kind":"Name","value":"AuthUserFields"}}]}},{"kind":"Field","name":{"kind":"Name","value":"accessToken"}},{"kind":"Field","name":{"kind":"Name","value":"refreshToken"}}]}}]}},{"kind":"FragmentDefinition","name":{"kind":"Name","value":"AuthUserFields"},"typeCondition":{"kind":"NamedType","name":{"kind":"Name","value":"AuthUser"}},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"name"}},{"kind":"Field","name":{"kind":"Name","value":"email"}},{"kind":"Field","name":{"kind":"Name","value":"cpfMasked"}},{"kind":"Field","name":{"kind":"Name","value":"role"}},{"kind":"Field","name":{"kind":"Name","value":"createdAt"}}]}}]} as unknown as DocumentNode<RegisterMutation, RegisterMutationVariables>;
export const LoginDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"mutation","name":{"kind":"Name","value":"Login"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"input"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"LoginInput"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"login"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"input"},"value":{"kind":"Variable","name":{"kind":"Name","value":"input"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"user"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"FragmentSpread","name":{"kind":"Name","value":"AuthUserFields"}}]}},{"kind":"Field","name":{"kind":"Name","value":"accessToken"}},{"kind":"Field","name":{"kind":"Name","value":"refreshToken"}}]}}]}},{"kind":"FragmentDefinition","name":{"kind":"Name","value":"AuthUserFields"},"typeCondition":{"kind":"NamedType","name":{"kind":"Name","value":"AuthUser"}},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"name"}},{"kind":"Field","name":{"kind":"Name","value":"email"}},{"kind":"Field","name":{"kind":"Name","value":"cpfMasked"}},{"kind":"Field","name":{"kind":"Name","value":"role"}},{"kind":"Field","name":{"kind":"Name","value":"createdAt"}}]}}]} as unknown as DocumentNode<LoginMutation, LoginMutationVariables>;
export const RefreshSessionDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"mutation","name":{"kind":"Name","value":"RefreshSession"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"input"}},"type":{"kind":"NamedType","name":{"kind":"Name","value":"RefreshSessionInput"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"refreshSession"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"input"},"value":{"kind":"Variable","name":{"kind":"Name","value":"input"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"user"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"FragmentSpread","name":{"kind":"Name","value":"AuthUserFields"}}]}},{"kind":"Field","name":{"kind":"Name","value":"accessToken"}},{"kind":"Field","name":{"kind":"Name","value":"refreshToken"}}]}}]}},{"kind":"FragmentDefinition","name":{"kind":"Name","value":"AuthUserFields"},"typeCondition":{"kind":"NamedType","name":{"kind":"Name","value":"AuthUser"}},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"name"}},{"kind":"Field","name":{"kind":"Name","value":"email"}},{"kind":"Field","name":{"kind":"Name","value":"cpfMasked"}},{"kind":"Field","name":{"kind":"Name","value":"role"}},{"kind":"Field","name":{"kind":"Name","value":"createdAt"}}]}}]} as unknown as DocumentNode<RefreshSessionMutation, RefreshSessionMutationVariables>;
export const LogoutDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"mutation","name":{"kind":"Name","value":"Logout"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"input"}},"type":{"kind":"NamedType","name":{"kind":"Name","value":"LogoutInput"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"logout"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"input"},"value":{"kind":"Variable","name":{"kind":"Name","value":"input"}}}]}]}}]} as unknown as DocumentNode<LogoutMutation, LogoutMutationVariables>;
export const CreateEventDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"mutation","name":{"kind":"Name","value":"CreateEvent"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"input"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"CreateEventInput"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"createEvent"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"input"},"value":{"kind":"Variable","name":{"kind":"Name","value":"input"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"title"}},{"kind":"Field","name":{"kind":"Name","value":"slug"}},{"kind":"Field","name":{"kind":"Name","value":"status"}}]}}]}}]} as unknown as DocumentNode<CreateEventMutation, CreateEventMutationVariables>;
export const UpdateEventDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"mutation","name":{"kind":"Name","value":"UpdateEvent"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"id"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"UUID"}}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"input"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"UpdateEventInput"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"updateEvent"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"id"},"value":{"kind":"Variable","name":{"kind":"Name","value":"id"}}},{"kind":"Argument","name":{"kind":"Name","value":"input"},"value":{"kind":"Variable","name":{"kind":"Name","value":"input"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"title"}},{"kind":"Field","name":{"kind":"Name","value":"slug"}},{"kind":"Field","name":{"kind":"Name","value":"status"}},{"kind":"Field","name":{"kind":"Name","value":"coverImageKey"}},{"kind":"Field","name":{"kind":"Name","value":"coverImageUrl"}}]}}]}}]} as unknown as DocumentNode<UpdateEventMutation, UpdateEventMutationVariables>;
export const PublishEventDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"mutation","name":{"kind":"Name","value":"PublishEvent"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"id"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"UUID"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"publishEvent"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"id"},"value":{"kind":"Variable","name":{"kind":"Name","value":"id"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"status"}}]}}]}}]} as unknown as DocumentNode<PublishEventMutation, PublishEventMutationVariables>;
export const CreateSectorDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"mutation","name":{"kind":"Name","value":"CreateSector"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"input"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"CreateSectorInput"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"createSector"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"input"},"value":{"kind":"Variable","name":{"kind":"Name","value":"input"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"name"}},{"kind":"Field","name":{"kind":"Name","value":"kind"}},{"kind":"Field","name":{"kind":"Name","value":"capacity"}},{"kind":"Field","name":{"kind":"Name","value":"halfPriceQuota"}}]}}]}}]} as unknown as DocumentNode<CreateSectorMutation, CreateSectorMutationVariables>;
export const UpdateSectorDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"mutation","name":{"kind":"Name","value":"UpdateSector"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"id"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"UUID"}}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"input"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"UpdateSectorInput"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"updateSector"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"id"},"value":{"kind":"Variable","name":{"kind":"Name","value":"id"}}},{"kind":"Argument","name":{"kind":"Name","value":"input"},"value":{"kind":"Variable","name":{"kind":"Name","value":"input"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"name"}},{"kind":"Field","name":{"kind":"Name","value":"capacity"}},{"kind":"Field","name":{"kind":"Name","value":"halfPriceQuota"}}]}}]}}]} as unknown as DocumentNode<UpdateSectorMutation, UpdateSectorMutationVariables>;
export const DeleteSectorDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"mutation","name":{"kind":"Name","value":"DeleteSector"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"id"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"UUID"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"deleteSector"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"id"},"value":{"kind":"Variable","name":{"kind":"Name","value":"id"}}}]}]}}]} as unknown as DocumentNode<DeleteSectorMutation, DeleteSectorMutationVariables>;
export const GenerateSectorSeatsDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"mutation","name":{"kind":"Name","value":"GenerateSectorSeats"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"sectorId"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"UUID"}}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"gridConfig"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"GridConfigInput"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"generateSectorSeats"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"sectorId"},"value":{"kind":"Variable","name":{"kind":"Name","value":"sectorId"}}},{"kind":"Argument","name":{"kind":"Name","value":"gridConfig"},"value":{"kind":"Variable","name":{"kind":"Name","value":"gridConfig"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"capacity"}},{"kind":"Field","name":{"kind":"Name","value":"halfPriceQuota"}},{"kind":"Field","name":{"kind":"Name","value":"gridConfig"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"rows"}},{"kind":"Field","name":{"kind":"Name","value":"cols"}},{"kind":"Field","name":{"kind":"Name","value":"aisleAfterCols"}},{"kind":"Field","name":{"kind":"Name","value":"aisleAfterRows"}},{"kind":"Field","name":{"kind":"Name","value":"blockedCodes"}}]}}]}}]}}]} as unknown as DocumentNode<GenerateSectorSeatsMutation, GenerateSectorSeatsMutationVariables>;
export const CreateTicketBatchDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"mutation","name":{"kind":"Name","value":"CreateTicketBatch"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"input"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"CreateTicketBatchInput"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"createTicketBatch"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"input"},"value":{"kind":"Variable","name":{"kind":"Name","value":"input"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"name"}},{"kind":"Field","name":{"kind":"Name","value":"sortOrder"}},{"kind":"Field","name":{"kind":"Name","value":"priceCents"}},{"kind":"Field","name":{"kind":"Name","value":"capacity"}},{"kind":"Field","name":{"kind":"Name","value":"status"}}]}}]}}]} as unknown as DocumentNode<CreateTicketBatchMutation, CreateTicketBatchMutationVariables>;
export const UpdateTicketBatchDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"mutation","name":{"kind":"Name","value":"UpdateTicketBatch"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"id"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"UUID"}}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"input"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"UpdateTicketBatchInput"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"updateTicketBatch"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"id"},"value":{"kind":"Variable","name":{"kind":"Name","value":"id"}}},{"kind":"Argument","name":{"kind":"Name","value":"input"},"value":{"kind":"Variable","name":{"kind":"Name","value":"input"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"name"}},{"kind":"Field","name":{"kind":"Name","value":"sortOrder"}},{"kind":"Field","name":{"kind":"Name","value":"priceCents"}},{"kind":"Field","name":{"kind":"Name","value":"capacity"}},{"kind":"Field","name":{"kind":"Name","value":"status"}}]}}]}}]} as unknown as DocumentNode<UpdateTicketBatchMutation, UpdateTicketBatchMutationVariables>;
export const DeleteTicketBatchDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"mutation","name":{"kind":"Name","value":"DeleteTicketBatch"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"id"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"UUID"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"deleteTicketBatch"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"id"},"value":{"kind":"Variable","name":{"kind":"Name","value":"id"}}}]}]}}]} as unknown as DocumentNode<DeleteTicketBatchMutation, DeleteTicketBatchMutationVariables>;
export const ValidateTicketOnlineDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"mutation","name":{"kind":"Name","value":"ValidateTicketOnline"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"eventId"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"UUID"}}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"gateSectorId"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"UUID"}}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"gateName"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"String"}}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"qrPayload"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"String"}}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"clientScanId"}},"type":{"kind":"NamedType","name":{"kind":"Name","value":"String"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"validateTicketOnline"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"eventId"},"value":{"kind":"Variable","name":{"kind":"Name","value":"eventId"}}},{"kind":"Argument","name":{"kind":"Name","value":"gateSectorId"},"value":{"kind":"Variable","name":{"kind":"Name","value":"gateSectorId"}}},{"kind":"Argument","name":{"kind":"Name","value":"gateName"},"value":{"kind":"Variable","name":{"kind":"Name","value":"gateName"}}},{"kind":"Argument","name":{"kind":"Name","value":"qrPayload"},"value":{"kind":"Variable","name":{"kind":"Name","value":"qrPayload"}}},{"kind":"Argument","name":{"kind":"Name","value":"clientScanId"},"value":{"kind":"Variable","name":{"kind":"Name","value":"clientScanId"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"result"}},{"kind":"Field","name":{"kind":"Name","value":"color"}},{"kind":"Field","name":{"kind":"Name","value":"message"}},{"kind":"Field","name":{"kind":"Name","value":"ticketId"}},{"kind":"Field","name":{"kind":"Name","value":"ownerName"}},{"kind":"Field","name":{"kind":"Name","value":"sectorName"}},{"kind":"Field","name":{"kind":"Name","value":"pricingTier"}},{"kind":"Field","name":{"kind":"Name","value":"checkedInAt"}},{"kind":"Field","name":{"kind":"Name","value":"checkedInGate"}}]}}]}}]} as unknown as DocumentNode<ValidateTicketOnlineMutation, ValidateTicketOnlineMutationVariables>;
export const SyncOfflineCheckinsDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"mutation","name":{"kind":"Name","value":"SyncOfflineCheckins"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"eventId"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"UUID"}}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"sinceCursor"}},"type":{"kind":"NamedType","name":{"kind":"Name","value":"DateTime"}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"scans"}},"type":{"kind":"NonNullType","type":{"kind":"ListType","type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"OfflineCheckinScanInput"}}}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"syncOfflineCheckins"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"eventId"},"value":{"kind":"Variable","name":{"kind":"Name","value":"eventId"}}},{"kind":"Argument","name":{"kind":"Name","value":"sinceCursor"},"value":{"kind":"Variable","name":{"kind":"Name","value":"sinceCursor"}}},{"kind":"Argument","name":{"kind":"Name","value":"scans"},"value":{"kind":"Variable","name":{"kind":"Name","value":"scans"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"syncedCount"}},{"kind":"Field","name":{"kind":"Name","value":"nextCursor"}},{"kind":"Field","name":{"kind":"Name","value":"results"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"clientScanId"}},{"kind":"Field","name":{"kind":"Name","value":"ticketId"}},{"kind":"Field","name":{"kind":"Name","value":"result"}},{"kind":"Field","name":{"kind":"Name","value":"wasDuplicate"}}]}},{"kind":"Field","name":{"kind":"Name","value":"conflicts"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"eventId"}},{"kind":"Field","name":{"kind":"Name","value":"ticketId"}},{"kind":"Field","name":{"kind":"Name","value":"firstGate"}},{"kind":"Field","name":{"kind":"Name","value":"firstScannedAt"}},{"kind":"Field","name":{"kind":"Name","value":"secondGate"}},{"kind":"Field","name":{"kind":"Name","value":"secondScannedAt"}},{"kind":"Field","name":{"kind":"Name","value":"detectedAt"}}]}},{"kind":"Field","name":{"kind":"Name","value":"deltaTickets"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"ticketId"}},{"kind":"Field","name":{"kind":"Name","value":"eventId"}},{"kind":"Field","name":{"kind":"Name","value":"sectorId"}},{"kind":"Field","name":{"kind":"Name","value":"sectorName"}},{"kind":"Field","name":{"kind":"Name","value":"seatId"}},{"kind":"Field","name":{"kind":"Name","value":"ownerName"}},{"kind":"Field","name":{"kind":"Name","value":"pricingTier"}},{"kind":"Field","name":{"kind":"Name","value":"status"}},{"kind":"Field","name":{"kind":"Name","value":"totpSecret"}},{"kind":"Field","name":{"kind":"Name","value":"transferVersion"}},{"kind":"Field","name":{"kind":"Name","value":"checkedInAt"}},{"kind":"Field","name":{"kind":"Name","value":"checkedInGate"}}]}}]}}]}}]} as unknown as DocumentNode<SyncOfflineCheckinsMutation, SyncOfflineCheckinsMutationVariables>;
export const StartCheckoutDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"mutation","name":{"kind":"Name","value":"StartCheckout"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"input"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"StartCheckoutInput"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"startCheckout"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"input"},"value":{"kind":"Variable","name":{"kind":"Name","value":"input"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"FragmentSpread","name":{"kind":"Name","value":"PaymentFields"}}]}}]}},{"kind":"FragmentDefinition","name":{"kind":"Name","value":"PaymentFields"},"typeCondition":{"kind":"NamedType","name":{"kind":"Name","value":"Payment"}},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"orderId"}},{"kind":"Field","name":{"kind":"Name","value":"method"}},{"kind":"Field","name":{"kind":"Name","value":"status"}},{"kind":"Field","name":{"kind":"Name","value":"amountCents"}},{"kind":"Field","name":{"kind":"Name","value":"externalId"}},{"kind":"Field","name":{"kind":"Name","value":"failureReason"}},{"kind":"Field","name":{"kind":"Name","value":"pixCopyPaste"}},{"kind":"Field","name":{"kind":"Name","value":"pixQrPayload"}},{"kind":"Field","name":{"kind":"Name","value":"cardLast4"}},{"kind":"Field","name":{"kind":"Name","value":"cardBrand"}},{"kind":"Field","name":{"kind":"Name","value":"createdAt"}},{"kind":"Field","name":{"kind":"Name","value":"updatedAt"}}]}}]} as unknown as DocumentNode<StartCheckoutMutation, StartCheckoutMutationVariables>;
export const CancelAndRefundOrderDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"mutation","name":{"kind":"Name","value":"CancelAndRefundOrder"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"input"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"CancelAndRefundOrderInput"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"cancelAndRefundOrder"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"input"},"value":{"kind":"Variable","name":{"kind":"Name","value":"input"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"FragmentSpread","name":{"kind":"Name","value":"OrderFields"}}]}}]}},{"kind":"FragmentDefinition","name":{"kind":"Name","value":"OrderItemFields"},"typeCondition":{"kind":"NamedType","name":{"kind":"Name","value":"OrderItem"}},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"orderId"}},{"kind":"Field","name":{"kind":"Name","value":"sectorId"}},{"kind":"Field","name":{"kind":"Name","value":"batchId"}},{"kind":"Field","name":{"kind":"Name","value":"seatId"}},{"kind":"Field","name":{"kind":"Name","value":"pricingTier"}},{"kind":"Field","name":{"kind":"Name","value":"unitPriceCents"}},{"kind":"Field","name":{"kind":"Name","value":"status"}}]}},{"kind":"FragmentDefinition","name":{"kind":"Name","value":"OrderFields"},"typeCondition":{"kind":"NamedType","name":{"kind":"Name","value":"Order"}},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"eventId"}},{"kind":"Field","name":{"kind":"Name","value":"buyerId"}},{"kind":"Field","name":{"kind":"Name","value":"status"}},{"kind":"Field","name":{"kind":"Name","value":"fraudStatus"}},{"kind":"Field","name":{"kind":"Name","value":"totalCents"}},{"kind":"Field","name":{"kind":"Name","value":"expiresAt"}},{"kind":"Field","name":{"kind":"Name","value":"remainingSeconds"}},{"kind":"Field","name":{"kind":"Name","value":"paidAt"}},{"kind":"Field","name":{"kind":"Name","value":"cancelledAt"}},{"kind":"Field","name":{"kind":"Name","value":"createdAt"}},{"kind":"Field","name":{"kind":"Name","value":"items"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"FragmentSpread","name":{"kind":"Name","value":"OrderItemFields"}}]}}]}}]} as unknown as DocumentNode<CancelAndRefundOrderMutation, CancelAndRefundOrderMutationVariables>;
export const ReserveTicketsDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"mutation","name":{"kind":"Name","value":"ReserveTickets"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"input"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"ReserveTicketsInput"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"reserveTickets"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"input"},"value":{"kind":"Variable","name":{"kind":"Name","value":"input"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"FragmentSpread","name":{"kind":"Name","value":"OrderFields"}}]}}]}},{"kind":"FragmentDefinition","name":{"kind":"Name","value":"OrderItemFields"},"typeCondition":{"kind":"NamedType","name":{"kind":"Name","value":"OrderItem"}},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"orderId"}},{"kind":"Field","name":{"kind":"Name","value":"sectorId"}},{"kind":"Field","name":{"kind":"Name","value":"batchId"}},{"kind":"Field","name":{"kind":"Name","value":"seatId"}},{"kind":"Field","name":{"kind":"Name","value":"pricingTier"}},{"kind":"Field","name":{"kind":"Name","value":"unitPriceCents"}},{"kind":"Field","name":{"kind":"Name","value":"status"}}]}},{"kind":"FragmentDefinition","name":{"kind":"Name","value":"OrderFields"},"typeCondition":{"kind":"NamedType","name":{"kind":"Name","value":"Order"}},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"eventId"}},{"kind":"Field","name":{"kind":"Name","value":"buyerId"}},{"kind":"Field","name":{"kind":"Name","value":"status"}},{"kind":"Field","name":{"kind":"Name","value":"fraudStatus"}},{"kind":"Field","name":{"kind":"Name","value":"totalCents"}},{"kind":"Field","name":{"kind":"Name","value":"expiresAt"}},{"kind":"Field","name":{"kind":"Name","value":"remainingSeconds"}},{"kind":"Field","name":{"kind":"Name","value":"paidAt"}},{"kind":"Field","name":{"kind":"Name","value":"cancelledAt"}},{"kind":"Field","name":{"kind":"Name","value":"createdAt"}},{"kind":"Field","name":{"kind":"Name","value":"items"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"FragmentSpread","name":{"kind":"Name","value":"OrderItemFields"}}]}}]}}]} as unknown as DocumentNode<ReserveTicketsMutation, ReserveTicketsMutationVariables>;
export const CancelReservationDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"mutation","name":{"kind":"Name","value":"CancelReservation"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"orderId"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"UUID"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"cancelReservation"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"orderId"},"value":{"kind":"Variable","name":{"kind":"Name","value":"orderId"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"FragmentSpread","name":{"kind":"Name","value":"OrderFields"}}]}}]}},{"kind":"FragmentDefinition","name":{"kind":"Name","value":"OrderItemFields"},"typeCondition":{"kind":"NamedType","name":{"kind":"Name","value":"OrderItem"}},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"orderId"}},{"kind":"Field","name":{"kind":"Name","value":"sectorId"}},{"kind":"Field","name":{"kind":"Name","value":"batchId"}},{"kind":"Field","name":{"kind":"Name","value":"seatId"}},{"kind":"Field","name":{"kind":"Name","value":"pricingTier"}},{"kind":"Field","name":{"kind":"Name","value":"unitPriceCents"}},{"kind":"Field","name":{"kind":"Name","value":"status"}}]}},{"kind":"FragmentDefinition","name":{"kind":"Name","value":"OrderFields"},"typeCondition":{"kind":"NamedType","name":{"kind":"Name","value":"Order"}},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"eventId"}},{"kind":"Field","name":{"kind":"Name","value":"buyerId"}},{"kind":"Field","name":{"kind":"Name","value":"status"}},{"kind":"Field","name":{"kind":"Name","value":"fraudStatus"}},{"kind":"Field","name":{"kind":"Name","value":"totalCents"}},{"kind":"Field","name":{"kind":"Name","value":"expiresAt"}},{"kind":"Field","name":{"kind":"Name","value":"remainingSeconds"}},{"kind":"Field","name":{"kind":"Name","value":"paidAt"}},{"kind":"Field","name":{"kind":"Name","value":"cancelledAt"}},{"kind":"Field","name":{"kind":"Name","value":"createdAt"}},{"kind":"Field","name":{"kind":"Name","value":"items"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"FragmentSpread","name":{"kind":"Name","value":"OrderItemFields"}}]}}]}}]} as unknown as DocumentNode<CancelReservationMutation, CancelReservationMutationVariables>;
export const EventsDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"query","name":{"kind":"Name","value":"Events"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"filter"}},"type":{"kind":"NamedType","name":{"kind":"Name","value":"EventsFilterInput"}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"page"}},"type":{"kind":"NamedType","name":{"kind":"Name","value":"Int"}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"limit"}},"type":{"kind":"NamedType","name":{"kind":"Name","value":"Int"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"events"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"filter"},"value":{"kind":"Variable","name":{"kind":"Name","value":"filter"}}},{"kind":"Argument","name":{"kind":"Name","value":"page"},"value":{"kind":"Variable","name":{"kind":"Name","value":"page"}}},{"kind":"Argument","name":{"kind":"Name","value":"limit"},"value":{"kind":"Variable","name":{"kind":"Name","value":"limit"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"total"}},{"kind":"Field","name":{"kind":"Name","value":"page"}},{"kind":"Field","name":{"kind":"Name","value":"limit"}},{"kind":"Field","name":{"kind":"Name","value":"totalPages"}},{"kind":"Field","name":{"kind":"Name","value":"items"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"title"}},{"kind":"Field","name":{"kind":"Name","value":"slug"}},{"kind":"Field","name":{"kind":"Name","value":"venueName"}},{"kind":"Field","name":{"kind":"Name","value":"status"}},{"kind":"Field","name":{"kind":"Name","value":"coverImageUrl"}},{"kind":"Field","name":{"kind":"Name","value":"salesOpenAt"}},{"kind":"Field","name":{"kind":"Name","value":"startsAt"}},{"kind":"Field","name":{"kind":"Name","value":"sectors"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"name"}},{"kind":"Field","name":{"kind":"Name","value":"kind"}},{"kind":"Field","name":{"kind":"Name","value":"capacity"}},{"kind":"Field","name":{"kind":"Name","value":"availabilitySummary"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"availableCount"}},{"kind":"Field","name":{"kind":"Name","value":"status"}}]}},{"kind":"Field","name":{"kind":"Name","value":"batches"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"name"}},{"kind":"Field","name":{"kind":"Name","value":"sortOrder"}},{"kind":"Field","name":{"kind":"Name","value":"priceCents"}},{"kind":"Field","name":{"kind":"Name","value":"status"}}]}}]}}]}}]}}]}}]} as unknown as DocumentNode<EventsQuery, EventsQueryVariables>;
export const EventBySlugDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"query","name":{"kind":"Name","value":"EventBySlug"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"slug"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"String"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"event"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"slug"},"value":{"kind":"Variable","name":{"kind":"Name","value":"slug"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"organizerId"}},{"kind":"Field","name":{"kind":"Name","value":"title"}},{"kind":"Field","name":{"kind":"Name","value":"slug"}},{"kind":"Field","name":{"kind":"Name","value":"description"}},{"kind":"Field","name":{"kind":"Name","value":"venueName"}},{"kind":"Field","name":{"kind":"Name","value":"status"}},{"kind":"Field","name":{"kind":"Name","value":"coverImageKey"}},{"kind":"Field","name":{"kind":"Name","value":"coverImageUrl"}},{"kind":"Field","name":{"kind":"Name","value":"salesOpenAt"}},{"kind":"Field","name":{"kind":"Name","value":"startsAt"}},{"kind":"Field","name":{"kind":"Name","value":"maxTicketsPerCpf"}},{"kind":"Field","name":{"kind":"Name","value":"transferCutoffHours"}},{"kind":"Field","name":{"kind":"Name","value":"reservationTtlSeconds"}},{"kind":"Field","name":{"kind":"Name","value":"maxConcurrentBuyers"}},{"kind":"Field","name":{"kind":"Name","value":"mapLayout"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"width"}},{"kind":"Field","name":{"kind":"Name","value":"height"}},{"kind":"Field","name":{"kind":"Name","value":"stageLabel"}},{"kind":"Field","name":{"kind":"Name","value":"stageRect"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"x"}},{"kind":"Field","name":{"kind":"Name","value":"y"}},{"kind":"Field","name":{"kind":"Name","value":"width"}},{"kind":"Field","name":{"kind":"Name","value":"height"}}]}}]}},{"kind":"Field","name":{"kind":"Name","value":"sectors"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"eventId"}},{"kind":"Field","name":{"kind":"Name","value":"name"}},{"kind":"Field","name":{"kind":"Name","value":"kind"}},{"kind":"Field","name":{"kind":"Name","value":"capacity"}},{"kind":"Field","name":{"kind":"Name","value":"halfPriceRatio"}},{"kind":"Field","name":{"kind":"Name","value":"halfPriceQuota"}},{"kind":"Field","name":{"kind":"Name","value":"halfPriceReservedCount"}},{"kind":"Field","name":{"kind":"Name","value":"halfPriceSoldCount"}},{"kind":"Field","name":{"kind":"Name","value":"svgShape"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"kind"}},{"kind":"Field","name":{"kind":"Name","value":"x"}},{"kind":"Field","name":{"kind":"Name","value":"y"}},{"kind":"Field","name":{"kind":"Name","value":"width"}},{"kind":"Field","name":{"kind":"Name","value":"height"}},{"kind":"Field","name":{"kind":"Name","value":"points"}},{"kind":"Field","name":{"kind":"Name","value":"labelX"}},{"kind":"Field","name":{"kind":"Name","value":"labelY"}}]}},{"kind":"Field","name":{"kind":"Name","value":"gridConfig"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"rows"}},{"kind":"Field","name":{"kind":"Name","value":"cols"}},{"kind":"Field","name":{"kind":"Name","value":"aisleAfterCols"}},{"kind":"Field","name":{"kind":"Name","value":"aisleAfterRows"}},{"kind":"Field","name":{"kind":"Name","value":"blockedCodes"}}]}},{"kind":"Field","name":{"kind":"Name","value":"availabilitySummary"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"totalCapacity"}},{"kind":"Field","name":{"kind":"Name","value":"availableCount"}},{"kind":"Field","name":{"kind":"Name","value":"reservedCount"}},{"kind":"Field","name":{"kind":"Name","value":"soldCount"}},{"kind":"Field","name":{"kind":"Name","value":"halfPriceQuota"}},{"kind":"Field","name":{"kind":"Name","value":"halfPriceAvailableCount"}},{"kind":"Field","name":{"kind":"Name","value":"status"}}]}},{"kind":"Field","name":{"kind":"Name","value":"batches"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"sectorId"}},{"kind":"Field","name":{"kind":"Name","value":"name"}},{"kind":"Field","name":{"kind":"Name","value":"sortOrder"}},{"kind":"Field","name":{"kind":"Name","value":"priceCents"}},{"kind":"Field","name":{"kind":"Name","value":"capacity"}},{"kind":"Field","name":{"kind":"Name","value":"reservedCount"}},{"kind":"Field","name":{"kind":"Name","value":"soldCount"}},{"kind":"Field","name":{"kind":"Name","value":"status"}},{"kind":"Field","name":{"kind":"Name","value":"startsAt"}},{"kind":"Field","name":{"kind":"Name","value":"endsAt"}}]}},{"kind":"Field","name":{"kind":"Name","value":"seats"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"sectorId"}},{"kind":"Field","name":{"kind":"Name","value":"rowLabel"}},{"kind":"Field","name":{"kind":"Name","value":"colNumber"}},{"kind":"Field","name":{"kind":"Name","value":"code"}},{"kind":"Field","name":{"kind":"Name","value":"status"}},{"kind":"Field","name":{"kind":"Name","value":"isBlocked"}}]}}]}}]}}]}}]} as unknown as DocumentNode<EventBySlugQuery, EventBySlugQueryVariables>;
export const EventByIdDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"query","name":{"kind":"Name","value":"EventById"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"id"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"UUID"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"eventById"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"id"},"value":{"kind":"Variable","name":{"kind":"Name","value":"id"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"organizerId"}},{"kind":"Field","name":{"kind":"Name","value":"title"}},{"kind":"Field","name":{"kind":"Name","value":"slug"}},{"kind":"Field","name":{"kind":"Name","value":"description"}},{"kind":"Field","name":{"kind":"Name","value":"venueName"}},{"kind":"Field","name":{"kind":"Name","value":"status"}},{"kind":"Field","name":{"kind":"Name","value":"coverImageKey"}},{"kind":"Field","name":{"kind":"Name","value":"coverImageUrl"}},{"kind":"Field","name":{"kind":"Name","value":"salesOpenAt"}},{"kind":"Field","name":{"kind":"Name","value":"startsAt"}},{"kind":"Field","name":{"kind":"Name","value":"maxTicketsPerCpf"}},{"kind":"Field","name":{"kind":"Name","value":"transferCutoffHours"}},{"kind":"Field","name":{"kind":"Name","value":"reservationTtlSeconds"}},{"kind":"Field","name":{"kind":"Name","value":"maxConcurrentBuyers"}},{"kind":"Field","name":{"kind":"Name","value":"mapLayout"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"width"}},{"kind":"Field","name":{"kind":"Name","value":"height"}},{"kind":"Field","name":{"kind":"Name","value":"stageLabel"}},{"kind":"Field","name":{"kind":"Name","value":"stageRect"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"x"}},{"kind":"Field","name":{"kind":"Name","value":"y"}},{"kind":"Field","name":{"kind":"Name","value":"width"}},{"kind":"Field","name":{"kind":"Name","value":"height"}}]}}]}},{"kind":"Field","name":{"kind":"Name","value":"sectors"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"eventId"}},{"kind":"Field","name":{"kind":"Name","value":"name"}},{"kind":"Field","name":{"kind":"Name","value":"kind"}},{"kind":"Field","name":{"kind":"Name","value":"capacity"}},{"kind":"Field","name":{"kind":"Name","value":"halfPriceRatio"}},{"kind":"Field","name":{"kind":"Name","value":"halfPriceQuota"}},{"kind":"Field","name":{"kind":"Name","value":"halfPriceReservedCount"}},{"kind":"Field","name":{"kind":"Name","value":"halfPriceSoldCount"}},{"kind":"Field","name":{"kind":"Name","value":"svgShape"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"kind"}},{"kind":"Field","name":{"kind":"Name","value":"x"}},{"kind":"Field","name":{"kind":"Name","value":"y"}},{"kind":"Field","name":{"kind":"Name","value":"width"}},{"kind":"Field","name":{"kind":"Name","value":"height"}},{"kind":"Field","name":{"kind":"Name","value":"points"}},{"kind":"Field","name":{"kind":"Name","value":"labelX"}},{"kind":"Field","name":{"kind":"Name","value":"labelY"}}]}},{"kind":"Field","name":{"kind":"Name","value":"gridConfig"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"rows"}},{"kind":"Field","name":{"kind":"Name","value":"cols"}},{"kind":"Field","name":{"kind":"Name","value":"aisleAfterCols"}},{"kind":"Field","name":{"kind":"Name","value":"aisleAfterRows"}},{"kind":"Field","name":{"kind":"Name","value":"blockedCodes"}}]}},{"kind":"Field","name":{"kind":"Name","value":"availabilitySummary"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"totalCapacity"}},{"kind":"Field","name":{"kind":"Name","value":"availableCount"}},{"kind":"Field","name":{"kind":"Name","value":"reservedCount"}},{"kind":"Field","name":{"kind":"Name","value":"soldCount"}},{"kind":"Field","name":{"kind":"Name","value":"halfPriceQuota"}},{"kind":"Field","name":{"kind":"Name","value":"halfPriceAvailableCount"}},{"kind":"Field","name":{"kind":"Name","value":"status"}}]}},{"kind":"Field","name":{"kind":"Name","value":"batches"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"sectorId"}},{"kind":"Field","name":{"kind":"Name","value":"name"}},{"kind":"Field","name":{"kind":"Name","value":"sortOrder"}},{"kind":"Field","name":{"kind":"Name","value":"priceCents"}},{"kind":"Field","name":{"kind":"Name","value":"capacity"}},{"kind":"Field","name":{"kind":"Name","value":"reservedCount"}},{"kind":"Field","name":{"kind":"Name","value":"soldCount"}},{"kind":"Field","name":{"kind":"Name","value":"status"}},{"kind":"Field","name":{"kind":"Name","value":"startsAt"}},{"kind":"Field","name":{"kind":"Name","value":"endsAt"}}]}},{"kind":"Field","name":{"kind":"Name","value":"seats"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"sectorId"}},{"kind":"Field","name":{"kind":"Name","value":"rowLabel"}},{"kind":"Field","name":{"kind":"Name","value":"colNumber"}},{"kind":"Field","name":{"kind":"Name","value":"code"}},{"kind":"Field","name":{"kind":"Name","value":"status"}},{"kind":"Field","name":{"kind":"Name","value":"isBlocked"}}]}}]}}]}}]}}]} as unknown as DocumentNode<EventByIdQuery, EventByIdQueryVariables>;
export const MyEventsDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"query","name":{"kind":"Name","value":"MyEvents"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"page"}},"type":{"kind":"NamedType","name":{"kind":"Name","value":"Int"}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"limit"}},"type":{"kind":"NamedType","name":{"kind":"Name","value":"Int"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"myEvents"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"page"},"value":{"kind":"Variable","name":{"kind":"Name","value":"page"}}},{"kind":"Argument","name":{"kind":"Name","value":"limit"},"value":{"kind":"Variable","name":{"kind":"Name","value":"limit"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"total"}},{"kind":"Field","name":{"kind":"Name","value":"page"}},{"kind":"Field","name":{"kind":"Name","value":"limit"}},{"kind":"Field","name":{"kind":"Name","value":"totalPages"}},{"kind":"Field","name":{"kind":"Name","value":"items"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"title"}},{"kind":"Field","name":{"kind":"Name","value":"slug"}},{"kind":"Field","name":{"kind":"Name","value":"venueName"}},{"kind":"Field","name":{"kind":"Name","value":"status"}},{"kind":"Field","name":{"kind":"Name","value":"coverImageUrl"}},{"kind":"Field","name":{"kind":"Name","value":"salesOpenAt"}},{"kind":"Field","name":{"kind":"Name","value":"startsAt"}},{"kind":"Field","name":{"kind":"Name","value":"sectors"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"name"}},{"kind":"Field","name":{"kind":"Name","value":"kind"}},{"kind":"Field","name":{"kind":"Name","value":"capacity"}}]}}]}}]}}]}}]} as unknown as DocumentNode<MyEventsQuery, MyEventsQueryVariables>;
export const DownloadEventCheckinBundleDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"query","name":{"kind":"Name","value":"DownloadEventCheckinBundle"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"eventId"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"UUID"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"downloadEventCheckinBundle"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"eventId"},"value":{"kind":"Variable","name":{"kind":"Name","value":"eventId"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"eventId"}},{"kind":"Field","name":{"kind":"Name","value":"eventTitle"}},{"kind":"Field","name":{"kind":"Name","value":"generatedAt"}},{"kind":"Field","name":{"kind":"Name","value":"tickets"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"ticketId"}},{"kind":"Field","name":{"kind":"Name","value":"eventId"}},{"kind":"Field","name":{"kind":"Name","value":"sectorId"}},{"kind":"Field","name":{"kind":"Name","value":"sectorName"}},{"kind":"Field","name":{"kind":"Name","value":"seatId"}},{"kind":"Field","name":{"kind":"Name","value":"ownerName"}},{"kind":"Field","name":{"kind":"Name","value":"pricingTier"}},{"kind":"Field","name":{"kind":"Name","value":"status"}},{"kind":"Field","name":{"kind":"Name","value":"totpSecret"}},{"kind":"Field","name":{"kind":"Name","value":"transferVersion"}},{"kind":"Field","name":{"kind":"Name","value":"checkedInAt"}},{"kind":"Field","name":{"kind":"Name","value":"checkedInGate"}}]}}]}}]}}]} as unknown as DocumentNode<DownloadEventCheckinBundleQuery, DownloadEventCheckinBundleQueryVariables>;
export const EventCheckinConflictsDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"query","name":{"kind":"Name","value":"EventCheckinConflicts"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"eventId"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"UUID"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"eventCheckinConflicts"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"eventId"},"value":{"kind":"Variable","name":{"kind":"Name","value":"eventId"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"eventId"}},{"kind":"Field","name":{"kind":"Name","value":"ticketId"}},{"kind":"Field","name":{"kind":"Name","value":"firstGate"}},{"kind":"Field","name":{"kind":"Name","value":"firstScannedAt"}},{"kind":"Field","name":{"kind":"Name","value":"secondGate"}},{"kind":"Field","name":{"kind":"Name","value":"secondScannedAt"}},{"kind":"Field","name":{"kind":"Name","value":"detectedAt"}}]}}]}}]} as unknown as DocumentNode<EventCheckinConflictsQuery, EventCheckinConflictsQueryVariables>;
export const HealthCheckDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"query","name":{"kind":"Name","value":"HealthCheck"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"health"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"status"}},{"kind":"Field","name":{"kind":"Name","value":"service"}},{"kind":"Field","name":{"kind":"Name","value":"timestamp"}}]}}]}}]} as unknown as DocumentNode<HealthCheckQuery, HealthCheckQueryVariables>;
export const MeDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"query","name":{"kind":"Name","value":"Me"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"me"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"name"}},{"kind":"Field","name":{"kind":"Name","value":"email"}},{"kind":"Field","name":{"kind":"Name","value":"cpfMasked"}},{"kind":"Field","name":{"kind":"Name","value":"role"}},{"kind":"Field","name":{"kind":"Name","value":"createdAt"}}]}}]}}]} as unknown as DocumentNode<MeQuery, MeQueryVariables>;
export const OrderPaymentDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"query","name":{"kind":"Name","value":"OrderPayment"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"orderId"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"UUID"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"orderPayment"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"orderId"},"value":{"kind":"Variable","name":{"kind":"Name","value":"orderId"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"FragmentSpread","name":{"kind":"Name","value":"PaymentFields"}}]}}]}},{"kind":"FragmentDefinition","name":{"kind":"Name","value":"PaymentFields"},"typeCondition":{"kind":"NamedType","name":{"kind":"Name","value":"Payment"}},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"orderId"}},{"kind":"Field","name":{"kind":"Name","value":"method"}},{"kind":"Field","name":{"kind":"Name","value":"status"}},{"kind":"Field","name":{"kind":"Name","value":"amountCents"}},{"kind":"Field","name":{"kind":"Name","value":"externalId"}},{"kind":"Field","name":{"kind":"Name","value":"failureReason"}},{"kind":"Field","name":{"kind":"Name","value":"pixCopyPaste"}},{"kind":"Field","name":{"kind":"Name","value":"pixQrPayload"}},{"kind":"Field","name":{"kind":"Name","value":"cardLast4"}},{"kind":"Field","name":{"kind":"Name","value":"cardBrand"}},{"kind":"Field","name":{"kind":"Name","value":"createdAt"}},{"kind":"Field","name":{"kind":"Name","value":"updatedAt"}}]}}]} as unknown as DocumentNode<OrderPaymentQuery, OrderPaymentQueryVariables>;
export const MyOrdersDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"query","name":{"kind":"Name","value":"MyOrders"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"myOrders"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"FragmentSpread","name":{"kind":"Name","value":"OrderFields"}},{"kind":"Field","name":{"kind":"Name","value":"payment"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"FragmentSpread","name":{"kind":"Name","value":"PaymentFields"}}]}}]}}]}},{"kind":"FragmentDefinition","name":{"kind":"Name","value":"OrderItemFields"},"typeCondition":{"kind":"NamedType","name":{"kind":"Name","value":"OrderItem"}},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"orderId"}},{"kind":"Field","name":{"kind":"Name","value":"sectorId"}},{"kind":"Field","name":{"kind":"Name","value":"batchId"}},{"kind":"Field","name":{"kind":"Name","value":"seatId"}},{"kind":"Field","name":{"kind":"Name","value":"pricingTier"}},{"kind":"Field","name":{"kind":"Name","value":"unitPriceCents"}},{"kind":"Field","name":{"kind":"Name","value":"status"}}]}},{"kind":"FragmentDefinition","name":{"kind":"Name","value":"OrderFields"},"typeCondition":{"kind":"NamedType","name":{"kind":"Name","value":"Order"}},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"eventId"}},{"kind":"Field","name":{"kind":"Name","value":"buyerId"}},{"kind":"Field","name":{"kind":"Name","value":"status"}},{"kind":"Field","name":{"kind":"Name","value":"fraudStatus"}},{"kind":"Field","name":{"kind":"Name","value":"totalCents"}},{"kind":"Field","name":{"kind":"Name","value":"expiresAt"}},{"kind":"Field","name":{"kind":"Name","value":"remainingSeconds"}},{"kind":"Field","name":{"kind":"Name","value":"paidAt"}},{"kind":"Field","name":{"kind":"Name","value":"cancelledAt"}},{"kind":"Field","name":{"kind":"Name","value":"createdAt"}},{"kind":"Field","name":{"kind":"Name","value":"items"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"FragmentSpread","name":{"kind":"Name","value":"OrderItemFields"}}]}}]}},{"kind":"FragmentDefinition","name":{"kind":"Name","value":"PaymentFields"},"typeCondition":{"kind":"NamedType","name":{"kind":"Name","value":"Payment"}},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"orderId"}},{"kind":"Field","name":{"kind":"Name","value":"method"}},{"kind":"Field","name":{"kind":"Name","value":"status"}},{"kind":"Field","name":{"kind":"Name","value":"amountCents"}},{"kind":"Field","name":{"kind":"Name","value":"externalId"}},{"kind":"Field","name":{"kind":"Name","value":"failureReason"}},{"kind":"Field","name":{"kind":"Name","value":"pixCopyPaste"}},{"kind":"Field","name":{"kind":"Name","value":"pixQrPayload"}},{"kind":"Field","name":{"kind":"Name","value":"cardLast4"}},{"kind":"Field","name":{"kind":"Name","value":"cardBrand"}},{"kind":"Field","name":{"kind":"Name","value":"createdAt"}},{"kind":"Field","name":{"kind":"Name","value":"updatedAt"}}]}}]} as unknown as DocumentNode<MyOrdersQuery, MyOrdersQueryVariables>;
export const MyTicketsDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"query","name":{"kind":"Name","value":"MyTickets"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"myTickets"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"FragmentSpread","name":{"kind":"Name","value":"TicketFields"}}]}}]}},{"kind":"FragmentDefinition","name":{"kind":"Name","value":"TicketFields"},"typeCondition":{"kind":"NamedType","name":{"kind":"Name","value":"Ticket"}},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"orderItemId"}},{"kind":"Field","name":{"kind":"Name","value":"eventId"}},{"kind":"Field","name":{"kind":"Name","value":"sectorId"}},{"kind":"Field","name":{"kind":"Name","value":"seatId"}},{"kind":"Field","name":{"kind":"Name","value":"ownerId"}},{"kind":"Field","name":{"kind":"Name","value":"ownerName"}},{"kind":"Field","name":{"kind":"Name","value":"pricingTier"}},{"kind":"Field","name":{"kind":"Name","value":"status"}},{"kind":"Field","name":{"kind":"Name","value":"transferVersion"}},{"kind":"Field","name":{"kind":"Name","value":"checkedInAt"}},{"kind":"Field","name":{"kind":"Name","value":"checkedInGate"}},{"kind":"Field","name":{"kind":"Name","value":"createdAt"}},{"kind":"Field","name":{"kind":"Name","value":"eventTitle"}},{"kind":"Field","name":{"kind":"Name","value":"eventVenueName"}},{"kind":"Field","name":{"kind":"Name","value":"eventStartsAt"}},{"kind":"Field","name":{"kind":"Name","value":"sectorName"}},{"kind":"Field","name":{"kind":"Name","value":"seatCode"}}]}}]} as unknown as DocumentNode<MyTicketsQuery, MyTicketsQueryVariables>;
export const EventOrdersDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"query","name":{"kind":"Name","value":"EventOrders"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"eventId"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"UUID"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"eventOrders"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"eventId"},"value":{"kind":"Variable","name":{"kind":"Name","value":"eventId"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"eventId"}},{"kind":"Field","name":{"kind":"Name","value":"buyerId"}},{"kind":"Field","name":{"kind":"Name","value":"buyerName"}},{"kind":"Field","name":{"kind":"Name","value":"buyerCpfMasked"}},{"kind":"Field","name":{"kind":"Name","value":"status"}},{"kind":"Field","name":{"kind":"Name","value":"fraudStatus"}},{"kind":"Field","name":{"kind":"Name","value":"totalCents"}},{"kind":"Field","name":{"kind":"Name","value":"expiresAt"}},{"kind":"Field","name":{"kind":"Name","value":"remainingSeconds"}},{"kind":"Field","name":{"kind":"Name","value":"paidAt"}},{"kind":"Field","name":{"kind":"Name","value":"cancelledAt"}},{"kind":"Field","name":{"kind":"Name","value":"createdAt"}},{"kind":"Field","name":{"kind":"Name","value":"items"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"FragmentSpread","name":{"kind":"Name","value":"OrderItemFields"}}]}},{"kind":"Field","name":{"kind":"Name","value":"payment"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"FragmentSpread","name":{"kind":"Name","value":"PaymentFields"}}]}}]}}]}},{"kind":"FragmentDefinition","name":{"kind":"Name","value":"OrderItemFields"},"typeCondition":{"kind":"NamedType","name":{"kind":"Name","value":"OrderItem"}},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"orderId"}},{"kind":"Field","name":{"kind":"Name","value":"sectorId"}},{"kind":"Field","name":{"kind":"Name","value":"batchId"}},{"kind":"Field","name":{"kind":"Name","value":"seatId"}},{"kind":"Field","name":{"kind":"Name","value":"pricingTier"}},{"kind":"Field","name":{"kind":"Name","value":"unitPriceCents"}},{"kind":"Field","name":{"kind":"Name","value":"status"}}]}},{"kind":"FragmentDefinition","name":{"kind":"Name","value":"PaymentFields"},"typeCondition":{"kind":"NamedType","name":{"kind":"Name","value":"Payment"}},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"orderId"}},{"kind":"Field","name":{"kind":"Name","value":"method"}},{"kind":"Field","name":{"kind":"Name","value":"status"}},{"kind":"Field","name":{"kind":"Name","value":"amountCents"}},{"kind":"Field","name":{"kind":"Name","value":"externalId"}},{"kind":"Field","name":{"kind":"Name","value":"failureReason"}},{"kind":"Field","name":{"kind":"Name","value":"pixCopyPaste"}},{"kind":"Field","name":{"kind":"Name","value":"pixQrPayload"}},{"kind":"Field","name":{"kind":"Name","value":"cardLast4"}},{"kind":"Field","name":{"kind":"Name","value":"cardBrand"}},{"kind":"Field","name":{"kind":"Name","value":"createdAt"}},{"kind":"Field","name":{"kind":"Name","value":"updatedAt"}}]}}]} as unknown as DocumentNode<EventOrdersQuery, EventOrdersQueryVariables>;
export const MyActiveReservationDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"query","name":{"kind":"Name","value":"MyActiveReservation"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"eventId"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"UUID"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"myActiveReservation"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"eventId"},"value":{"kind":"Variable","name":{"kind":"Name","value":"eventId"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"FragmentSpread","name":{"kind":"Name","value":"OrderFields"}}]}}]}},{"kind":"FragmentDefinition","name":{"kind":"Name","value":"OrderItemFields"},"typeCondition":{"kind":"NamedType","name":{"kind":"Name","value":"OrderItem"}},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"orderId"}},{"kind":"Field","name":{"kind":"Name","value":"sectorId"}},{"kind":"Field","name":{"kind":"Name","value":"batchId"}},{"kind":"Field","name":{"kind":"Name","value":"seatId"}},{"kind":"Field","name":{"kind":"Name","value":"pricingTier"}},{"kind":"Field","name":{"kind":"Name","value":"unitPriceCents"}},{"kind":"Field","name":{"kind":"Name","value":"status"}}]}},{"kind":"FragmentDefinition","name":{"kind":"Name","value":"OrderFields"},"typeCondition":{"kind":"NamedType","name":{"kind":"Name","value":"Order"}},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"eventId"}},{"kind":"Field","name":{"kind":"Name","value":"buyerId"}},{"kind":"Field","name":{"kind":"Name","value":"status"}},{"kind":"Field","name":{"kind":"Name","value":"fraudStatus"}},{"kind":"Field","name":{"kind":"Name","value":"totalCents"}},{"kind":"Field","name":{"kind":"Name","value":"expiresAt"}},{"kind":"Field","name":{"kind":"Name","value":"remainingSeconds"}},{"kind":"Field","name":{"kind":"Name","value":"paidAt"}},{"kind":"Field","name":{"kind":"Name","value":"cancelledAt"}},{"kind":"Field","name":{"kind":"Name","value":"createdAt"}},{"kind":"Field","name":{"kind":"Name","value":"items"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"FragmentSpread","name":{"kind":"Name","value":"OrderItemFields"}}]}}]}}]} as unknown as DocumentNode<MyActiveReservationQuery, MyActiveReservationQueryVariables>;
export const OrderByIdDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"query","name":{"kind":"Name","value":"OrderById"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"id"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"UUID"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"order"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"id"},"value":{"kind":"Variable","name":{"kind":"Name","value":"id"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"FragmentSpread","name":{"kind":"Name","value":"OrderFields"}}]}}]}},{"kind":"FragmentDefinition","name":{"kind":"Name","value":"OrderItemFields"},"typeCondition":{"kind":"NamedType","name":{"kind":"Name","value":"OrderItem"}},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"orderId"}},{"kind":"Field","name":{"kind":"Name","value":"sectorId"}},{"kind":"Field","name":{"kind":"Name","value":"batchId"}},{"kind":"Field","name":{"kind":"Name","value":"seatId"}},{"kind":"Field","name":{"kind":"Name","value":"pricingTier"}},{"kind":"Field","name":{"kind":"Name","value":"unitPriceCents"}},{"kind":"Field","name":{"kind":"Name","value":"status"}}]}},{"kind":"FragmentDefinition","name":{"kind":"Name","value":"OrderFields"},"typeCondition":{"kind":"NamedType","name":{"kind":"Name","value":"Order"}},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"eventId"}},{"kind":"Field","name":{"kind":"Name","value":"buyerId"}},{"kind":"Field","name":{"kind":"Name","value":"status"}},{"kind":"Field","name":{"kind":"Name","value":"fraudStatus"}},{"kind":"Field","name":{"kind":"Name","value":"totalCents"}},{"kind":"Field","name":{"kind":"Name","value":"expiresAt"}},{"kind":"Field","name":{"kind":"Name","value":"remainingSeconds"}},{"kind":"Field","name":{"kind":"Name","value":"paidAt"}},{"kind":"Field","name":{"kind":"Name","value":"cancelledAt"}},{"kind":"Field","name":{"kind":"Name","value":"createdAt"}},{"kind":"Field","name":{"kind":"Name","value":"items"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"FragmentSpread","name":{"kind":"Name","value":"OrderItemFields"}}]}}]}}]} as unknown as DocumentNode<OrderByIdQuery, OrderByIdQueryVariables>;
export const CheckinConflictAlertDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"subscription","name":{"kind":"Name","value":"CheckinConflictAlert"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"eventId"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"UUID"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"checkinConflictAlert"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"eventId"},"value":{"kind":"Variable","name":{"kind":"Name","value":"eventId"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"eventId"}},{"kind":"Field","name":{"kind":"Name","value":"ticketId"}},{"kind":"Field","name":{"kind":"Name","value":"firstGate"}},{"kind":"Field","name":{"kind":"Name","value":"firstScannedAt"}},{"kind":"Field","name":{"kind":"Name","value":"secondGate"}},{"kind":"Field","name":{"kind":"Name","value":"secondScannedAt"}},{"kind":"Field","name":{"kind":"Name","value":"detectedAt"}}]}}]}}]} as unknown as DocumentNode<CheckinConflictAlertSubscription, CheckinConflictAlertSubscriptionVariables>;