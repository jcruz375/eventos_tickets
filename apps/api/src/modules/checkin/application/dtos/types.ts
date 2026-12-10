import type { TCheckinResult } from '@/modules/checkin/domain/constants.js';
import type { TPricingTier, TTicketStatus } from '@/modules/ticketing/domain/constants.js';

export interface ICheckinBundleTicketDto {
  ticketId: string;
  eventId: string;
  sectorId: string;
  sectorName: string;
  seatId: string | null;
  ownerName: string;
  pricingTier: TPricingTier;
  status: TTicketStatus;
  totpSecret: string;
  transferVersion: number;
  checkedInAt: string | null;
  checkedInGate: string | null;
}

export interface IDownloadEventCheckinBundleInput {
  eventId: string;
  actorId: string;
  actorRole: string;
}

export interface IDownloadEventCheckinBundleOutput {
  eventId: string;
  eventTitle: string;
  generatedAt: string;
  tickets: ICheckinBundleTicketDto[];
}

export interface IValidateTicketOnlineInput {
  eventId: string;
  gateSectorId: string;
  gateName: string;
  qrPayload: string;
  clientScanId?: string;
  staffUserId: string;
  actorRole: string;
}

export interface IValidateTicketOnlineOutput {
  result: TCheckinResult;
  color: 'GREEN' | 'YELLOW' | 'RED';
  message: string;
  ticketId: string | null;
  ownerName: string | null;
  sectorName: string | null;
  pricingTier: TPricingTier | null;
  checkedInAt: string | null;
  checkedInGate: string | null;
}

export interface IOfflineCheckinScanItem {
  clientScanId: string;
  ticketId: string;
  gateName: string;
  gateSectorId: string;
  scannedAt: string;
}

export interface ISyncOfflineCheckinsInput {
  eventId: string;
  staffUserId: string;
  actorRole: string;
  sinceCursor?: string | null;
  scans: readonly IOfflineCheckinScanItem[];
}

export interface ISyncOfflineCheckinResultDto {
  clientScanId: string;
  ticketId: string;
  result: TCheckinResult;
  wasDuplicate: boolean;
}

export interface ICheckinConflictAlertDto {
  id: string;
  eventId: string;
  ticketId: string;
  firstGate: string;
  firstScannedAt: string;
  secondGate: string;
  secondScannedAt: string;
  detectedAt: string;
}

export interface ISyncOfflineCheckinsOutput {
  syncedCount: number;
  nextCursor: string;
  results: ISyncOfflineCheckinResultDto[];
  conflicts: ICheckinConflictAlertDto[];
  deltaTickets: ICheckinBundleTicketDto[];
}

export interface IListEventCheckinConflictsInput {
  eventId: string;
  actorId: string;
  actorRole: string;
}
