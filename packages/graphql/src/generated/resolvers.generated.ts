import type { GraphQLResolveInfo, GraphQLScalarType, GraphQLScalarTypeConfig } from 'graphql';
export type Maybe<T> = T | null;
export type InputMaybe<T> = Maybe<T>;
export type Exact<T extends { [key: string]: unknown }> = { [K in keyof T]: T[K] };
export type MakeOptional<T, K extends keyof T> = Omit<T, K> & { [SubKey in K]?: Maybe<T[SubKey]> };
export type MakeMaybe<T, K extends keyof T> = Omit<T, K> & { [SubKey in K]: Maybe<T[SubKey]> };
export type MakeEmpty<T extends { [key: string]: unknown }, K extends keyof T> = { [_ in K]?: never };
export type Incremental<T> = T | { [P in keyof T]?: P extends ' $fragmentName' | '__typename' ? T[P] : never };
export type RequireFields<T, K extends keyof T> = Omit<T, K> & { [P in K]-?: NonNullable<T[P]> };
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



export type ResolverTypeWrapper<T> = Promise<T> | T;


export type ResolverWithResolve<TResult, TParent, TContext, TArgs> = {
  resolve: ResolverFn<TResult, TParent, TContext, TArgs>;
};
export type Resolver<TResult, TParent = {}, TContext = {}, TArgs = {}> = ResolverFn<TResult, TParent, TContext, TArgs> | ResolverWithResolve<TResult, TParent, TContext, TArgs>;

export type ResolverFn<TResult, TParent, TContext, TArgs> = (
  parent: TParent,
  args: TArgs,
  context: TContext,
  info: GraphQLResolveInfo
) => Promise<TResult> | TResult;

export type SubscriptionSubscribeFn<TResult, TParent, TContext, TArgs> = (
  parent: TParent,
  args: TArgs,
  context: TContext,
  info: GraphQLResolveInfo
) => AsyncIterable<TResult> | Promise<AsyncIterable<TResult>>;

export type SubscriptionResolveFn<TResult, TParent, TContext, TArgs> = (
  parent: TParent,
  args: TArgs,
  context: TContext,
  info: GraphQLResolveInfo
) => TResult | Promise<TResult>;

export interface SubscriptionSubscriberObject<TResult, TKey extends string, TParent, TContext, TArgs> {
  subscribe: SubscriptionSubscribeFn<{ [key in TKey]: TResult }, TParent, TContext, TArgs>;
  resolve?: SubscriptionResolveFn<TResult, { [key in TKey]: TResult }, TContext, TArgs>;
}

export interface SubscriptionResolverObject<TResult, TParent, TContext, TArgs> {
  subscribe: SubscriptionSubscribeFn<any, TParent, TContext, TArgs>;
  resolve: SubscriptionResolveFn<TResult, any, TContext, TArgs>;
}

export type SubscriptionObject<TResult, TKey extends string, TParent, TContext, TArgs> =
  | SubscriptionSubscriberObject<TResult, TKey, TParent, TContext, TArgs>
  | SubscriptionResolverObject<TResult, TParent, TContext, TArgs>;

export type SubscriptionResolver<TResult, TKey extends string, TParent = {}, TContext = {}, TArgs = {}> =
  | ((...args: any[]) => SubscriptionObject<TResult, TKey, TParent, TContext, TArgs>)
  | SubscriptionObject<TResult, TKey, TParent, TContext, TArgs>;

export type TypeResolveFn<TTypes, TParent = {}, TContext = {}> = (
  parent: TParent,
  context: TContext,
  info: GraphQLResolveInfo
) => Maybe<TTypes> | Promise<Maybe<TTypes>>;

export type IsTypeOfResolverFn<T = {}, TContext = {}> = (obj: T, context: TContext, info: GraphQLResolveInfo) => boolean | Promise<boolean>;

export type NextResolverFn<T> = () => Promise<T>;

export type DirectiveResolverFn<TResult = {}, TParent = {}, TContext = {}, TArgs = {}> = (
  next: NextResolverFn<TResult>,
  parent: TParent,
  args: TArgs,
  context: TContext,
  info: GraphQLResolveInfo
) => TResult | Promise<TResult>;



/** Mapping between all available schema types and the resolvers types */
export type ResolversTypes = {
  AuthPayload: ResolverTypeWrapper<AuthPayload>;
  AuthUser: ResolverTypeWrapper<AuthUser>;
  Boolean: ResolverTypeWrapper<Scalars['Boolean']['output']>;
  CancelAndRefundOrderInput: CancelAndRefundOrderInput;
  CheckinBundleTicket: ResolverTypeWrapper<CheckinBundleTicket>;
  CheckinConflictAlert: ResolverTypeWrapper<CheckinConflictAlert>;
  CheckinFeedbackColor: CheckinFeedbackColor;
  CheckinResult: CheckinResult;
  CreateEventInput: CreateEventInput;
  CreateSectorInput: CreateSectorInput;
  CreateTicketBatchInput: CreateTicketBatchInput;
  DateTime: ResolverTypeWrapper<Scalars['DateTime']['output']>;
  Event: ResolverTypeWrapper<Event>;
  EventCheckinBundle: ResolverTypeWrapper<EventCheckinBundle>;
  EventConnection: ResolverTypeWrapper<EventConnection>;
  EventStatus: EventStatus;
  EventsFilterInput: EventsFilterInput;
  Float: ResolverTypeWrapper<Scalars['Float']['output']>;
  FraudStatus: FraudStatus;
  GridConfig: ResolverTypeWrapper<GridConfig>;
  GridConfigInput: GridConfigInput;
  HealthStatus: ResolverTypeWrapper<HealthStatus>;
  Int: ResolverTypeWrapper<Scalars['Int']['output']>;
  LoginInput: LoginInput;
  LogoutInput: LogoutInput;
  MapLayout: ResolverTypeWrapper<MapLayout>;
  MapLayoutInput: MapLayoutInput;
  MapRect: ResolverTypeWrapper<MapRect>;
  MapRectInput: MapRectInput;
  Mutation: ResolverTypeWrapper<{}>;
  OfflineCheckinScanInput: OfflineCheckinScanInput;
  Order: ResolverTypeWrapper<Order>;
  OrderItem: ResolverTypeWrapper<OrderItem>;
  OrderItemStatus: OrderItemStatus;
  OrderStatus: OrderStatus;
  OrganizerLiveMetrics: ResolverTypeWrapper<OrganizerLiveMetrics>;
  OrganizerOrder: ResolverTypeWrapper<OrganizerOrder>;
  Payment: ResolverTypeWrapper<Payment>;
  PaymentMethod: PaymentMethod;
  PaymentStatus: PaymentStatus;
  PricingTier: PricingTier;
  Query: ResolverTypeWrapper<{}>;
  QueueAnnouncement: ResolverTypeWrapper<QueueAnnouncement>;
  QueuePhase: QueuePhase;
  QueueStatus: ResolverTypeWrapper<QueueStatus>;
  RefreshSessionInput: RefreshSessionInput;
  RegisterInput: RegisterInput;
  ReserveTicketItemInput: ReserveTicketItemInput;
  ReserveTicketsInput: ReserveTicketsInput;
  Seat: ResolverTypeWrapper<Seat>;
  SeatAvailabilityBatch: ResolverTypeWrapper<SeatAvailabilityBatch>;
  SeatAvailabilityUpdate: ResolverTypeWrapper<SeatAvailabilityUpdate>;
  SeatStatus: SeatStatus;
  Sector: ResolverTypeWrapper<Sector>;
  SectorAvailabilityStatus: SectorAvailabilityStatus;
  SectorAvailabilitySummary: ResolverTypeWrapper<SectorAvailabilitySummary>;
  SectorKind: SectorKind;
  StartCheckoutInput: StartCheckoutInput;
  String: ResolverTypeWrapper<Scalars['String']['output']>;
  Subscription: ResolverTypeWrapper<{}>;
  SvgShape: ResolverTypeWrapper<SvgShape>;
  SvgShapeInput: SvgShapeInput;
  SvgShapeKind: SvgShapeKind;
  SyncOfflineCheckinResult: ResolverTypeWrapper<SyncOfflineCheckinResult>;
  SyncOfflineCheckinsPayload: ResolverTypeWrapper<SyncOfflineCheckinsPayload>;
  Ticket: ResolverTypeWrapper<Ticket>;
  TicketBatch: ResolverTypeWrapper<TicketBatch>;
  TicketBatchStatus: TicketBatchStatus;
  TicketStatus: TicketStatus;
  TransferTicketInput: TransferTicketInput;
  UUID: ResolverTypeWrapper<Scalars['UUID']['output']>;
  UpdateEventInput: UpdateEventInput;
  UpdateSectorInput: UpdateSectorInput;
  UpdateTicketBatchInput: UpdateTicketBatchInput;
  UserRole: UserRole;
  ValidateTicketOnlinePayload: ResolverTypeWrapper<ValidateTicketOnlinePayload>;
};

/** Mapping between all available schema types and the resolvers parents */
export type ResolversParentTypes = {
  AuthPayload: AuthPayload;
  AuthUser: AuthUser;
  Boolean: Scalars['Boolean']['output'];
  CancelAndRefundOrderInput: CancelAndRefundOrderInput;
  CheckinBundleTicket: CheckinBundleTicket;
  CheckinConflictAlert: CheckinConflictAlert;
  CreateEventInput: CreateEventInput;
  CreateSectorInput: CreateSectorInput;
  CreateTicketBatchInput: CreateTicketBatchInput;
  DateTime: Scalars['DateTime']['output'];
  Event: Event;
  EventCheckinBundle: EventCheckinBundle;
  EventConnection: EventConnection;
  EventsFilterInput: EventsFilterInput;
  Float: Scalars['Float']['output'];
  GridConfig: GridConfig;
  GridConfigInput: GridConfigInput;
  HealthStatus: HealthStatus;
  Int: Scalars['Int']['output'];
  LoginInput: LoginInput;
  LogoutInput: LogoutInput;
  MapLayout: MapLayout;
  MapLayoutInput: MapLayoutInput;
  MapRect: MapRect;
  MapRectInput: MapRectInput;
  Mutation: {};
  OfflineCheckinScanInput: OfflineCheckinScanInput;
  Order: Order;
  OrderItem: OrderItem;
  OrganizerLiveMetrics: OrganizerLiveMetrics;
  OrganizerOrder: OrganizerOrder;
  Payment: Payment;
  Query: {};
  QueueAnnouncement: QueueAnnouncement;
  QueueStatus: QueueStatus;
  RefreshSessionInput: RefreshSessionInput;
  RegisterInput: RegisterInput;
  ReserveTicketItemInput: ReserveTicketItemInput;
  ReserveTicketsInput: ReserveTicketsInput;
  Seat: Seat;
  SeatAvailabilityBatch: SeatAvailabilityBatch;
  SeatAvailabilityUpdate: SeatAvailabilityUpdate;
  Sector: Sector;
  SectorAvailabilitySummary: SectorAvailabilitySummary;
  StartCheckoutInput: StartCheckoutInput;
  String: Scalars['String']['output'];
  Subscription: {};
  SvgShape: SvgShape;
  SvgShapeInput: SvgShapeInput;
  SyncOfflineCheckinResult: SyncOfflineCheckinResult;
  SyncOfflineCheckinsPayload: SyncOfflineCheckinsPayload;
  Ticket: Ticket;
  TicketBatch: TicketBatch;
  TransferTicketInput: TransferTicketInput;
  UUID: Scalars['UUID']['output'];
  UpdateEventInput: UpdateEventInput;
  UpdateSectorInput: UpdateSectorInput;
  UpdateTicketBatchInput: UpdateTicketBatchInput;
  ValidateTicketOnlinePayload: ValidateTicketOnlinePayload;
};

export type AuthPayloadResolvers<ContextType = any, ParentType extends ResolversParentTypes['AuthPayload'] = ResolversParentTypes['AuthPayload']> = {
  accessToken?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  refreshToken?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  user?: Resolver<ResolversTypes['AuthUser'], ParentType, ContextType>;
  __isTypeOf?: IsTypeOfResolverFn<ParentType, ContextType>;
};

export type AuthUserResolvers<ContextType = any, ParentType extends ResolversParentTypes['AuthUser'] = ResolversParentTypes['AuthUser']> = {
  cpfMasked?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  createdAt?: Resolver<ResolversTypes['DateTime'], ParentType, ContextType>;
  email?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  id?: Resolver<ResolversTypes['UUID'], ParentType, ContextType>;
  name?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  role?: Resolver<ResolversTypes['UserRole'], ParentType, ContextType>;
  __isTypeOf?: IsTypeOfResolverFn<ParentType, ContextType>;
};

export type CheckinBundleTicketResolvers<ContextType = any, ParentType extends ResolversParentTypes['CheckinBundleTicket'] = ResolversParentTypes['CheckinBundleTicket']> = {
  checkedInAt?: Resolver<Maybe<ResolversTypes['DateTime']>, ParentType, ContextType>;
  checkedInGate?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  eventId?: Resolver<ResolversTypes['UUID'], ParentType, ContextType>;
  ownerName?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  pricingTier?: Resolver<ResolversTypes['PricingTier'], ParentType, ContextType>;
  seatId?: Resolver<Maybe<ResolversTypes['UUID']>, ParentType, ContextType>;
  sectorId?: Resolver<ResolversTypes['UUID'], ParentType, ContextType>;
  sectorName?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  status?: Resolver<ResolversTypes['TicketStatus'], ParentType, ContextType>;
  ticketId?: Resolver<ResolversTypes['UUID'], ParentType, ContextType>;
  totpSecret?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  transferVersion?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  __isTypeOf?: IsTypeOfResolverFn<ParentType, ContextType>;
};

export type CheckinConflictAlertResolvers<ContextType = any, ParentType extends ResolversParentTypes['CheckinConflictAlert'] = ResolversParentTypes['CheckinConflictAlert']> = {
  detectedAt?: Resolver<ResolversTypes['DateTime'], ParentType, ContextType>;
  eventId?: Resolver<ResolversTypes['UUID'], ParentType, ContextType>;
  firstGate?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  firstScannedAt?: Resolver<ResolversTypes['DateTime'], ParentType, ContextType>;
  id?: Resolver<ResolversTypes['UUID'], ParentType, ContextType>;
  secondGate?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  secondScannedAt?: Resolver<ResolversTypes['DateTime'], ParentType, ContextType>;
  ticketId?: Resolver<ResolversTypes['UUID'], ParentType, ContextType>;
  __isTypeOf?: IsTypeOfResolverFn<ParentType, ContextType>;
};

export interface DateTimeScalarConfig extends GraphQLScalarTypeConfig<ResolversTypes['DateTime'], any> {
  name: 'DateTime';
}

export type EventResolvers<ContextType = any, ParentType extends ResolversParentTypes['Event'] = ResolversParentTypes['Event']> = {
  coverImageKey?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  coverImageUrl?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  createdAt?: Resolver<ResolversTypes['DateTime'], ParentType, ContextType>;
  description?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  id?: Resolver<ResolversTypes['UUID'], ParentType, ContextType>;
  mapLayout?: Resolver<ResolversTypes['MapLayout'], ParentType, ContextType>;
  maxConcurrentBuyers?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  maxTicketsPerCpf?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  organizerId?: Resolver<ResolversTypes['UUID'], ParentType, ContextType>;
  reservationTtlSeconds?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  salesOpenAt?: Resolver<ResolversTypes['DateTime'], ParentType, ContextType>;
  sectors?: Resolver<Array<ResolversTypes['Sector']>, ParentType, ContextType>;
  slug?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  startsAt?: Resolver<ResolversTypes['DateTime'], ParentType, ContextType>;
  status?: Resolver<ResolversTypes['EventStatus'], ParentType, ContextType>;
  title?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  transferCutoffHours?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  venueName?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  __isTypeOf?: IsTypeOfResolverFn<ParentType, ContextType>;
};

export type EventCheckinBundleResolvers<ContextType = any, ParentType extends ResolversParentTypes['EventCheckinBundle'] = ResolversParentTypes['EventCheckinBundle']> = {
  eventId?: Resolver<ResolversTypes['UUID'], ParentType, ContextType>;
  eventTitle?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  generatedAt?: Resolver<ResolversTypes['DateTime'], ParentType, ContextType>;
  tickets?: Resolver<Array<ResolversTypes['CheckinBundleTicket']>, ParentType, ContextType>;
  __isTypeOf?: IsTypeOfResolverFn<ParentType, ContextType>;
};

export type EventConnectionResolvers<ContextType = any, ParentType extends ResolversParentTypes['EventConnection'] = ResolversParentTypes['EventConnection']> = {
  items?: Resolver<Array<ResolversTypes['Event']>, ParentType, ContextType>;
  limit?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  page?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  total?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  totalPages?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  __isTypeOf?: IsTypeOfResolverFn<ParentType, ContextType>;
};

export type GridConfigResolvers<ContextType = any, ParentType extends ResolversParentTypes['GridConfig'] = ResolversParentTypes['GridConfig']> = {
  aisleAfterCols?: Resolver<Array<ResolversTypes['Int']>, ParentType, ContextType>;
  aisleAfterRows?: Resolver<Array<ResolversTypes['String']>, ParentType, ContextType>;
  blockedCodes?: Resolver<Array<ResolversTypes['String']>, ParentType, ContextType>;
  cols?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  rows?: Resolver<Array<ResolversTypes['String']>, ParentType, ContextType>;
  __isTypeOf?: IsTypeOfResolverFn<ParentType, ContextType>;
};

export type HealthStatusResolvers<ContextType = any, ParentType extends ResolversParentTypes['HealthStatus'] = ResolversParentTypes['HealthStatus']> = {
  service?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  status?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  timestamp?: Resolver<ResolversTypes['DateTime'], ParentType, ContextType>;
  __isTypeOf?: IsTypeOfResolverFn<ParentType, ContextType>;
};

export type MapLayoutResolvers<ContextType = any, ParentType extends ResolversParentTypes['MapLayout'] = ResolversParentTypes['MapLayout']> = {
  height?: Resolver<ResolversTypes['Float'], ParentType, ContextType>;
  stageLabel?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  stageRect?: Resolver<Maybe<ResolversTypes['MapRect']>, ParentType, ContextType>;
  width?: Resolver<ResolversTypes['Float'], ParentType, ContextType>;
  __isTypeOf?: IsTypeOfResolverFn<ParentType, ContextType>;
};

export type MapRectResolvers<ContextType = any, ParentType extends ResolversParentTypes['MapRect'] = ResolversParentTypes['MapRect']> = {
  height?: Resolver<ResolversTypes['Float'], ParentType, ContextType>;
  width?: Resolver<ResolversTypes['Float'], ParentType, ContextType>;
  x?: Resolver<ResolversTypes['Float'], ParentType, ContextType>;
  y?: Resolver<ResolversTypes['Float'], ParentType, ContextType>;
  __isTypeOf?: IsTypeOfResolverFn<ParentType, ContextType>;
};

export type MutationResolvers<ContextType = any, ParentType extends ResolversParentTypes['Mutation'] = ResolversParentTypes['Mutation']> = {
  _empty?: Resolver<Maybe<ResolversTypes['Boolean']>, ParentType, ContextType>;
  cancelAndRefundOrder?: Resolver<ResolversTypes['Order'], ParentType, ContextType, RequireFields<MutationCancelAndRefundOrderArgs, 'input'>>;
  cancelReservation?: Resolver<ResolversTypes['Order'], ParentType, ContextType, RequireFields<MutationCancelReservationArgs, 'orderId'>>;
  createEvent?: Resolver<ResolversTypes['Event'], ParentType, ContextType, RequireFields<MutationCreateEventArgs, 'input'>>;
  createSector?: Resolver<ResolversTypes['Sector'], ParentType, ContextType, RequireFields<MutationCreateSectorArgs, 'input'>>;
  createTicketBatch?: Resolver<ResolversTypes['TicketBatch'], ParentType, ContextType, RequireFields<MutationCreateTicketBatchArgs, 'input'>>;
  deleteSector?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType, RequireFields<MutationDeleteSectorArgs, 'id'>>;
  deleteTicketBatch?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType, RequireFields<MutationDeleteTicketBatchArgs, 'id'>>;
  generateSectorSeats?: Resolver<ResolversTypes['Sector'], ParentType, ContextType, RequireFields<MutationGenerateSectorSeatsArgs, 'gridConfig' | 'sectorId'>>;
  joinWaitingRoom?: Resolver<ResolversTypes['QueueStatus'], ParentType, ContextType, RequireFields<MutationJoinWaitingRoomArgs, 'eventId'>>;
  login?: Resolver<ResolversTypes['AuthPayload'], ParentType, ContextType, RequireFields<MutationLoginArgs, 'input'>>;
  logout?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType, Partial<MutationLogoutArgs>>;
  publishEvent?: Resolver<ResolversTypes['Event'], ParentType, ContextType, RequireFields<MutationPublishEventArgs, 'id'>>;
  publishQueueAnnouncement?: Resolver<ResolversTypes['QueueAnnouncement'], ParentType, ContextType, RequireFields<MutationPublishQueueAnnouncementArgs, 'eventId' | 'message'>>;
  refreshSession?: Resolver<ResolversTypes['AuthPayload'], ParentType, ContextType, Partial<MutationRefreshSessionArgs>>;
  register?: Resolver<ResolversTypes['AuthPayload'], ParentType, ContextType, RequireFields<MutationRegisterArgs, 'input'>>;
  reserveTickets?: Resolver<ResolversTypes['Order'], ParentType, ContextType, RequireFields<MutationReserveTicketsArgs, 'input'>>;
  startCheckout?: Resolver<ResolversTypes['Payment'], ParentType, ContextType, RequireFields<MutationStartCheckoutArgs, 'input'>>;
  syncOfflineCheckins?: Resolver<ResolversTypes['SyncOfflineCheckinsPayload'], ParentType, ContextType, RequireFields<MutationSyncOfflineCheckinsArgs, 'eventId' | 'scans'>>;
  transferTicket?: Resolver<ResolversTypes['Ticket'], ParentType, ContextType, RequireFields<MutationTransferTicketArgs, 'input'>>;
  updateEvent?: Resolver<ResolversTypes['Event'], ParentType, ContextType, RequireFields<MutationUpdateEventArgs, 'id' | 'input'>>;
  updateSector?: Resolver<ResolversTypes['Sector'], ParentType, ContextType, RequireFields<MutationUpdateSectorArgs, 'id' | 'input'>>;
  updateTicketBatch?: Resolver<ResolversTypes['TicketBatch'], ParentType, ContextType, RequireFields<MutationUpdateTicketBatchArgs, 'id' | 'input'>>;
  validateTicketOnline?: Resolver<ResolversTypes['ValidateTicketOnlinePayload'], ParentType, ContextType, RequireFields<MutationValidateTicketOnlineArgs, 'eventId' | 'gateName' | 'gateSectorId' | 'qrPayload'>>;
};

export type OrderResolvers<ContextType = any, ParentType extends ResolversParentTypes['Order'] = ResolversParentTypes['Order']> = {
  buyerId?: Resolver<ResolversTypes['UUID'], ParentType, ContextType>;
  cancelledAt?: Resolver<Maybe<ResolversTypes['DateTime']>, ParentType, ContextType>;
  createdAt?: Resolver<ResolversTypes['DateTime'], ParentType, ContextType>;
  eventId?: Resolver<ResolversTypes['UUID'], ParentType, ContextType>;
  expiresAt?: Resolver<ResolversTypes['DateTime'], ParentType, ContextType>;
  fraudStatus?: Resolver<ResolversTypes['FraudStatus'], ParentType, ContextType>;
  id?: Resolver<ResolversTypes['UUID'], ParentType, ContextType>;
  items?: Resolver<Array<ResolversTypes['OrderItem']>, ParentType, ContextType>;
  paidAt?: Resolver<Maybe<ResolversTypes['DateTime']>, ParentType, ContextType>;
  payment?: Resolver<Maybe<ResolversTypes['Payment']>, ParentType, ContextType>;
  remainingSeconds?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  status?: Resolver<ResolversTypes['OrderStatus'], ParentType, ContextType>;
  totalCents?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  __isTypeOf?: IsTypeOfResolverFn<ParentType, ContextType>;
};

export type OrderItemResolvers<ContextType = any, ParentType extends ResolversParentTypes['OrderItem'] = ResolversParentTypes['OrderItem']> = {
  batchId?: Resolver<ResolversTypes['UUID'], ParentType, ContextType>;
  id?: Resolver<ResolversTypes['UUID'], ParentType, ContextType>;
  orderId?: Resolver<ResolversTypes['UUID'], ParentType, ContextType>;
  pricingTier?: Resolver<ResolversTypes['PricingTier'], ParentType, ContextType>;
  seatId?: Resolver<Maybe<ResolversTypes['UUID']>, ParentType, ContextType>;
  sectorId?: Resolver<ResolversTypes['UUID'], ParentType, ContextType>;
  status?: Resolver<ResolversTypes['OrderItemStatus'], ParentType, ContextType>;
  unitPriceCents?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  __isTypeOf?: IsTypeOfResolverFn<ParentType, ContextType>;
};

export type OrganizerLiveMetricsResolvers<ContextType = any, ParentType extends ResolversParentTypes['OrganizerLiveMetrics'] = ResolversParentTypes['OrganizerLiveMetrics']> = {
  abandonmentRate?: Resolver<ResolversTypes['Float'], ParentType, ContextType>;
  eventId?: Resolver<ResolversTypes['UUID'], ParentType, ContextType>;
  queueSize?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  reservedStockCount?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  salesPerMinute?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  updatedAt?: Resolver<ResolversTypes['DateTime'], ParentType, ContextType>;
  __isTypeOf?: IsTypeOfResolverFn<ParentType, ContextType>;
};

export type OrganizerOrderResolvers<ContextType = any, ParentType extends ResolversParentTypes['OrganizerOrder'] = ResolversParentTypes['OrganizerOrder']> = {
  buyerCpfMasked?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  buyerId?: Resolver<ResolversTypes['UUID'], ParentType, ContextType>;
  buyerName?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  cancelledAt?: Resolver<Maybe<ResolversTypes['DateTime']>, ParentType, ContextType>;
  createdAt?: Resolver<ResolversTypes['DateTime'], ParentType, ContextType>;
  eventId?: Resolver<ResolversTypes['UUID'], ParentType, ContextType>;
  expiresAt?: Resolver<ResolversTypes['DateTime'], ParentType, ContextType>;
  fraudStatus?: Resolver<ResolversTypes['FraudStatus'], ParentType, ContextType>;
  id?: Resolver<ResolversTypes['UUID'], ParentType, ContextType>;
  items?: Resolver<Array<ResolversTypes['OrderItem']>, ParentType, ContextType>;
  paidAt?: Resolver<Maybe<ResolversTypes['DateTime']>, ParentType, ContextType>;
  payment?: Resolver<Maybe<ResolversTypes['Payment']>, ParentType, ContextType>;
  remainingSeconds?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  status?: Resolver<ResolversTypes['OrderStatus'], ParentType, ContextType>;
  totalCents?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  __isTypeOf?: IsTypeOfResolverFn<ParentType, ContextType>;
};

export type PaymentResolvers<ContextType = any, ParentType extends ResolversParentTypes['Payment'] = ResolversParentTypes['Payment']> = {
  amountCents?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  cardBrand?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  cardLast4?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  createdAt?: Resolver<ResolversTypes['DateTime'], ParentType, ContextType>;
  externalId?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  failureReason?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  id?: Resolver<ResolversTypes['UUID'], ParentType, ContextType>;
  method?: Resolver<ResolversTypes['PaymentMethod'], ParentType, ContextType>;
  orderId?: Resolver<ResolversTypes['UUID'], ParentType, ContextType>;
  pixCopyPaste?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  pixQrPayload?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  status?: Resolver<ResolversTypes['PaymentStatus'], ParentType, ContextType>;
  updatedAt?: Resolver<ResolversTypes['DateTime'], ParentType, ContextType>;
  __isTypeOf?: IsTypeOfResolverFn<ParentType, ContextType>;
};

export type QueryResolvers<ContextType = any, ParentType extends ResolversParentTypes['Query'] = ResolversParentTypes['Query']> = {
  downloadEventCheckinBundle?: Resolver<ResolversTypes['EventCheckinBundle'], ParentType, ContextType, RequireFields<QueryDownloadEventCheckinBundleArgs, 'eventId'>>;
  event?: Resolver<Maybe<ResolversTypes['Event']>, ParentType, ContextType, RequireFields<QueryEventArgs, 'slug'>>;
  eventById?: Resolver<Maybe<ResolversTypes['Event']>, ParentType, ContextType, RequireFields<QueryEventByIdArgs, 'id'>>;
  eventCheckinConflicts?: Resolver<Array<ResolversTypes['CheckinConflictAlert']>, ParentType, ContextType, RequireFields<QueryEventCheckinConflictsArgs, 'eventId'>>;
  eventOrders?: Resolver<Array<ResolversTypes['OrganizerOrder']>, ParentType, ContextType, RequireFields<QueryEventOrdersArgs, 'eventId'>>;
  events?: Resolver<ResolversTypes['EventConnection'], ParentType, ContextType, Partial<QueryEventsArgs>>;
  health?: Resolver<ResolversTypes['HealthStatus'], ParentType, ContextType>;
  me?: Resolver<ResolversTypes['AuthUser'], ParentType, ContextType>;
  myActiveReservation?: Resolver<Maybe<ResolversTypes['Order']>, ParentType, ContextType, RequireFields<QueryMyActiveReservationArgs, 'eventId'>>;
  myEvents?: Resolver<ResolversTypes['EventConnection'], ParentType, ContextType, Partial<QueryMyEventsArgs>>;
  myOrders?: Resolver<Array<ResolversTypes['Order']>, ParentType, ContextType>;
  myTickets?: Resolver<Array<ResolversTypes['Ticket']>, ParentType, ContextType>;
  order?: Resolver<Maybe<ResolversTypes['Order']>, ParentType, ContextType, RequireFields<QueryOrderArgs, 'id'>>;
  orderPayment?: Resolver<Maybe<ResolversTypes['Payment']>, ParentType, ContextType, RequireFields<QueryOrderPaymentArgs, 'orderId'>>;
  queueAnnouncements?: Resolver<Array<ResolversTypes['QueueAnnouncement']>, ParentType, ContextType, RequireFields<QueryQueueAnnouncementsArgs, 'eventId'>>;
  queueStatus?: Resolver<ResolversTypes['QueueStatus'], ParentType, ContextType, RequireFields<QueryQueueStatusArgs, 'eventId'>>;
};

export type QueueAnnouncementResolvers<ContextType = any, ParentType extends ResolversParentTypes['QueueAnnouncement'] = ResolversParentTypes['QueueAnnouncement']> = {
  authorId?: Resolver<ResolversTypes['UUID'], ParentType, ContextType>;
  createdAt?: Resolver<ResolversTypes['DateTime'], ParentType, ContextType>;
  eventId?: Resolver<ResolversTypes['UUID'], ParentType, ContextType>;
  id?: Resolver<ResolversTypes['UUID'], ParentType, ContextType>;
  message?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  __isTypeOf?: IsTypeOfResolverFn<ParentType, ContextType>;
};

export type QueueStatusResolvers<ContextType = any, ParentType extends ResolversParentTypes['QueueStatus'] = ResolversParentTypes['QueueStatus']> = {
  announcements?: Resolver<Array<ResolversTypes['QueueAnnouncement']>, ParentType, ContextType>;
  etaSeconds?: Resolver<Maybe<ResolversTypes['Int']>, ParentType, ContextType>;
  eventId?: Resolver<ResolversTypes['UUID'], ParentType, ContextType>;
  phase?: Resolver<ResolversTypes['QueuePhase'], ParentType, ContextType>;
  position?: Resolver<Maybe<ResolversTypes['Int']>, ParentType, ContextType>;
  queuePassToken?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  totalInQueue?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  userId?: Resolver<ResolversTypes['UUID'], ParentType, ContextType>;
  __isTypeOf?: IsTypeOfResolverFn<ParentType, ContextType>;
};

export type SeatResolvers<ContextType = any, ParentType extends ResolversParentTypes['Seat'] = ResolversParentTypes['Seat']> = {
  code?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  colNumber?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  id?: Resolver<ResolversTypes['UUID'], ParentType, ContextType>;
  isBlocked?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType>;
  rowLabel?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  sectorId?: Resolver<ResolversTypes['UUID'], ParentType, ContextType>;
  status?: Resolver<ResolversTypes['SeatStatus'], ParentType, ContextType>;
  __isTypeOf?: IsTypeOfResolverFn<ParentType, ContextType>;
};

export type SeatAvailabilityBatchResolvers<ContextType = any, ParentType extends ResolversParentTypes['SeatAvailabilityBatch'] = ResolversParentTypes['SeatAvailabilityBatch']> = {
  eventId?: Resolver<ResolversTypes['UUID'], ParentType, ContextType>;
  sectorId?: Resolver<ResolversTypes['UUID'], ParentType, ContextType>;
  updatedAt?: Resolver<ResolversTypes['DateTime'], ParentType, ContextType>;
  updates?: Resolver<Array<ResolversTypes['SeatAvailabilityUpdate']>, ParentType, ContextType>;
  __isTypeOf?: IsTypeOfResolverFn<ParentType, ContextType>;
};

export type SeatAvailabilityUpdateResolvers<ContextType = any, ParentType extends ResolversParentTypes['SeatAvailabilityUpdate'] = ResolversParentTypes['SeatAvailabilityUpdate']> = {
  seatId?: Resolver<ResolversTypes['UUID'], ParentType, ContextType>;
  status?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  __isTypeOf?: IsTypeOfResolverFn<ParentType, ContextType>;
};

export type SectorResolvers<ContextType = any, ParentType extends ResolversParentTypes['Sector'] = ResolversParentTypes['Sector']> = {
  availabilitySummary?: Resolver<ResolversTypes['SectorAvailabilitySummary'], ParentType, ContextType>;
  batches?: Resolver<Array<ResolversTypes['TicketBatch']>, ParentType, ContextType>;
  capacity?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  eventId?: Resolver<ResolversTypes['UUID'], ParentType, ContextType>;
  gridConfig?: Resolver<Maybe<ResolversTypes['GridConfig']>, ParentType, ContextType>;
  halfPriceQuota?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  halfPriceRatio?: Resolver<ResolversTypes['Float'], ParentType, ContextType>;
  halfPriceReservedCount?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  halfPriceSoldCount?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  id?: Resolver<ResolversTypes['UUID'], ParentType, ContextType>;
  kind?: Resolver<ResolversTypes['SectorKind'], ParentType, ContextType>;
  name?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  seats?: Resolver<Array<ResolversTypes['Seat']>, ParentType, ContextType>;
  svgShape?: Resolver<ResolversTypes['SvgShape'], ParentType, ContextType>;
  __isTypeOf?: IsTypeOfResolverFn<ParentType, ContextType>;
};

export type SectorAvailabilitySummaryResolvers<ContextType = any, ParentType extends ResolversParentTypes['SectorAvailabilitySummary'] = ResolversParentTypes['SectorAvailabilitySummary']> = {
  availableCount?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  halfPriceAvailableCount?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  halfPriceQuota?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  reservedCount?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  soldCount?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  status?: Resolver<ResolversTypes['SectorAvailabilityStatus'], ParentType, ContextType>;
  totalCapacity?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  __isTypeOf?: IsTypeOfResolverFn<ParentType, ContextType>;
};

export type SubscriptionResolvers<ContextType = any, ParentType extends ResolversParentTypes['Subscription'] = ResolversParentTypes['Subscription']> = {
  _empty?: SubscriptionResolver<Maybe<ResolversTypes['Boolean']>, "_empty", ParentType, ContextType>;
  checkinConflictAlert?: SubscriptionResolver<ResolversTypes['CheckinConflictAlert'], "checkinConflictAlert", ParentType, ContextType, RequireFields<SubscriptionCheckinConflictAlertArgs, 'eventId'>>;
  organizerLiveMetrics?: SubscriptionResolver<ResolversTypes['OrganizerLiveMetrics'], "organizerLiveMetrics", ParentType, ContextType, RequireFields<SubscriptionOrganizerLiveMetricsArgs, 'eventId'>>;
  queueStatus?: SubscriptionResolver<ResolversTypes['QueueStatus'], "queueStatus", ParentType, ContextType, RequireFields<SubscriptionQueueStatusArgs, 'eventId'>>;
  seatAvailabilityUpdated?: SubscriptionResolver<ResolversTypes['SeatAvailabilityBatch'], "seatAvailabilityUpdated", ParentType, ContextType, RequireFields<SubscriptionSeatAvailabilityUpdatedArgs, 'eventId' | 'sectorId'>>;
};

export type SvgShapeResolvers<ContextType = any, ParentType extends ResolversParentTypes['SvgShape'] = ResolversParentTypes['SvgShape']> = {
  height?: Resolver<Maybe<ResolversTypes['Float']>, ParentType, ContextType>;
  kind?: Resolver<ResolversTypes['SvgShapeKind'], ParentType, ContextType>;
  labelX?: Resolver<Maybe<ResolversTypes['Float']>, ParentType, ContextType>;
  labelY?: Resolver<Maybe<ResolversTypes['Float']>, ParentType, ContextType>;
  points?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  width?: Resolver<Maybe<ResolversTypes['Float']>, ParentType, ContextType>;
  x?: Resolver<Maybe<ResolversTypes['Float']>, ParentType, ContextType>;
  y?: Resolver<Maybe<ResolversTypes['Float']>, ParentType, ContextType>;
  __isTypeOf?: IsTypeOfResolverFn<ParentType, ContextType>;
};

export type SyncOfflineCheckinResultResolvers<ContextType = any, ParentType extends ResolversParentTypes['SyncOfflineCheckinResult'] = ResolversParentTypes['SyncOfflineCheckinResult']> = {
  clientScanId?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  result?: Resolver<ResolversTypes['CheckinResult'], ParentType, ContextType>;
  ticketId?: Resolver<ResolversTypes['UUID'], ParentType, ContextType>;
  wasDuplicate?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType>;
  __isTypeOf?: IsTypeOfResolverFn<ParentType, ContextType>;
};

export type SyncOfflineCheckinsPayloadResolvers<ContextType = any, ParentType extends ResolversParentTypes['SyncOfflineCheckinsPayload'] = ResolversParentTypes['SyncOfflineCheckinsPayload']> = {
  conflicts?: Resolver<Array<ResolversTypes['CheckinConflictAlert']>, ParentType, ContextType>;
  deltaTickets?: Resolver<Array<ResolversTypes['CheckinBundleTicket']>, ParentType, ContextType>;
  nextCursor?: Resolver<ResolversTypes['DateTime'], ParentType, ContextType>;
  results?: Resolver<Array<ResolversTypes['SyncOfflineCheckinResult']>, ParentType, ContextType>;
  syncedCount?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  __isTypeOf?: IsTypeOfResolverFn<ParentType, ContextType>;
};

export type TicketResolvers<ContextType = any, ParentType extends ResolversParentTypes['Ticket'] = ResolversParentTypes['Ticket']> = {
  checkedInAt?: Resolver<Maybe<ResolversTypes['DateTime']>, ParentType, ContextType>;
  checkedInGate?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  createdAt?: Resolver<ResolversTypes['DateTime'], ParentType, ContextType>;
  eventId?: Resolver<ResolversTypes['UUID'], ParentType, ContextType>;
  eventStartsAt?: Resolver<ResolversTypes['DateTime'], ParentType, ContextType>;
  eventTitle?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  eventVenueName?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  id?: Resolver<ResolversTypes['UUID'], ParentType, ContextType>;
  orderItemId?: Resolver<ResolversTypes['UUID'], ParentType, ContextType>;
  ownerId?: Resolver<ResolversTypes['UUID'], ParentType, ContextType>;
  ownerName?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  pricingTier?: Resolver<ResolversTypes['PricingTier'], ParentType, ContextType>;
  seatCode?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  seatId?: Resolver<Maybe<ResolversTypes['UUID']>, ParentType, ContextType>;
  sectorId?: Resolver<ResolversTypes['UUID'], ParentType, ContextType>;
  sectorName?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  status?: Resolver<ResolversTypes['TicketStatus'], ParentType, ContextType>;
  totpSecret?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  transferCutoffHours?: Resolver<Maybe<ResolversTypes['Int']>, ParentType, ContextType>;
  transferVersion?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  __isTypeOf?: IsTypeOfResolverFn<ParentType, ContextType>;
};

export type TicketBatchResolvers<ContextType = any, ParentType extends ResolversParentTypes['TicketBatch'] = ResolversParentTypes['TicketBatch']> = {
  capacity?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  endsAt?: Resolver<Maybe<ResolversTypes['DateTime']>, ParentType, ContextType>;
  id?: Resolver<ResolversTypes['UUID'], ParentType, ContextType>;
  name?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  priceCents?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  reservedCount?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  sectorId?: Resolver<ResolversTypes['UUID'], ParentType, ContextType>;
  soldCount?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  sortOrder?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  startsAt?: Resolver<Maybe<ResolversTypes['DateTime']>, ParentType, ContextType>;
  status?: Resolver<ResolversTypes['TicketBatchStatus'], ParentType, ContextType>;
  __isTypeOf?: IsTypeOfResolverFn<ParentType, ContextType>;
};

export interface UuidScalarConfig extends GraphQLScalarTypeConfig<ResolversTypes['UUID'], any> {
  name: 'UUID';
}

export type ValidateTicketOnlinePayloadResolvers<ContextType = any, ParentType extends ResolversParentTypes['ValidateTicketOnlinePayload'] = ResolversParentTypes['ValidateTicketOnlinePayload']> = {
  checkedInAt?: Resolver<Maybe<ResolversTypes['DateTime']>, ParentType, ContextType>;
  checkedInGate?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  color?: Resolver<ResolversTypes['CheckinFeedbackColor'], ParentType, ContextType>;
  message?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  ownerName?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  pricingTier?: Resolver<Maybe<ResolversTypes['PricingTier']>, ParentType, ContextType>;
  result?: Resolver<ResolversTypes['CheckinResult'], ParentType, ContextType>;
  sectorName?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  ticketId?: Resolver<Maybe<ResolversTypes['UUID']>, ParentType, ContextType>;
  __isTypeOf?: IsTypeOfResolverFn<ParentType, ContextType>;
};

export type Resolvers<ContextType = any> = {
  AuthPayload?: AuthPayloadResolvers<ContextType>;
  AuthUser?: AuthUserResolvers<ContextType>;
  CheckinBundleTicket?: CheckinBundleTicketResolvers<ContextType>;
  CheckinConflictAlert?: CheckinConflictAlertResolvers<ContextType>;
  DateTime?: GraphQLScalarType;
  Event?: EventResolvers<ContextType>;
  EventCheckinBundle?: EventCheckinBundleResolvers<ContextType>;
  EventConnection?: EventConnectionResolvers<ContextType>;
  GridConfig?: GridConfigResolvers<ContextType>;
  HealthStatus?: HealthStatusResolvers<ContextType>;
  MapLayout?: MapLayoutResolvers<ContextType>;
  MapRect?: MapRectResolvers<ContextType>;
  Mutation?: MutationResolvers<ContextType>;
  Order?: OrderResolvers<ContextType>;
  OrderItem?: OrderItemResolvers<ContextType>;
  OrganizerLiveMetrics?: OrganizerLiveMetricsResolvers<ContextType>;
  OrganizerOrder?: OrganizerOrderResolvers<ContextType>;
  Payment?: PaymentResolvers<ContextType>;
  Query?: QueryResolvers<ContextType>;
  QueueAnnouncement?: QueueAnnouncementResolvers<ContextType>;
  QueueStatus?: QueueStatusResolvers<ContextType>;
  Seat?: SeatResolvers<ContextType>;
  SeatAvailabilityBatch?: SeatAvailabilityBatchResolvers<ContextType>;
  SeatAvailabilityUpdate?: SeatAvailabilityUpdateResolvers<ContextType>;
  Sector?: SectorResolvers<ContextType>;
  SectorAvailabilitySummary?: SectorAvailabilitySummaryResolvers<ContextType>;
  Subscription?: SubscriptionResolvers<ContextType>;
  SvgShape?: SvgShapeResolvers<ContextType>;
  SyncOfflineCheckinResult?: SyncOfflineCheckinResultResolvers<ContextType>;
  SyncOfflineCheckinsPayload?: SyncOfflineCheckinsPayloadResolvers<ContextType>;
  Ticket?: TicketResolvers<ContextType>;
  TicketBatch?: TicketBatchResolvers<ContextType>;
  UUID?: GraphQLScalarType;
  ValidateTicketOnlinePayload?: ValidateTicketOnlinePayloadResolvers<ContextType>;
};

