import type { OfflineCheckinDb } from '@/lib/checkin/offlineCheckinDb';
import { verifyTotpCode } from '@/lib/totp/totp';

export type TLocalScanColor = 'GREEN' | 'YELLOW' | 'RED';

export type TLocalScanResult =
  | 'APPROVED'
  | 'INVALID_QR'
  | 'CANCELLED'
  | 'TRANSFERRED'
  | 'EXPIRED_QR'
  | 'WRONG_SECTOR'
  | 'ALREADY_USED';

export interface ILocalScanInput {
  qrPayload: string;
  eventId: string;
  gateSectorId: string;
  gateName: string;
  nowMs?: number;
}

export interface ILocalScanOutput {
  result: TLocalScanResult;
  color: TLocalScanColor;
  message: string;
  ticketId: string | null;
  ownerName: string | null;
  sectorName: string | null;
  pricingTier: 'FULL' | 'HALF' | null;
  clientScanId: string | null;
}

function generateUuidV4(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (char) => {
    const rand = Math.floor(Math.random() * 16);
    const val = char === 'x' ? rand : (rand & 0x3) | 0x8;
    return val.toString(16);
  });
}

function formatHourMinute(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return '';
  }
  const h = String(date.getHours()).padStart(2, '0');
  const m = String(date.getMinutes()).padStart(2, '0');
  return `${h}h${m}`;
}

export class ScanDebouncer {
  private lastPayload: string | null = null;
  private lastScannedAtMs = 0;

  public constructor(private readonly cooldownMs: number = 2000) {}

  public shouldProcess(payload: string, nowMs: number = Date.now()): boolean {
    if (this.lastPayload === payload && nowMs - this.lastScannedAtMs < this.cooldownMs) {
      return false;
    }
    this.lastPayload = payload;
    this.lastScannedAtMs = nowMs;
    return true;
  }

  public reset(): void {
    this.lastPayload = null;
    this.lastScannedAtMs = 0;
  }
}

export async function validateTicketLocally(
  db: OfflineCheckinDb,
  input: ILocalScanInput,
): Promise<ILocalScanOutput> {
  const nowMs = input.nowMs ?? Date.now();
  const parts = input.qrPayload.trim().split(':');
  if (parts.length !== 3) {
    return {
      result: 'INVALID_QR',
      color: 'RED',
      message: 'QR Code inválido.',
      ticketId: null,
      ownerName: null,
      sectorName: null,
      pricingTier: null,
      clientScanId: null,
    };
  }

  const [ticketId, versionStr, code] = parts;
  const transferVersion = Number(versionStr);
  if (!ticketId || !Number.isInteger(transferVersion) || transferVersion < 1 || !code) {
    return {
      result: 'INVALID_QR',
      color: 'RED',
      message: 'QR Code inválido.',
      ticketId: null,
      ownerName: null,
      sectorName: null,
      pricingTier: null,
      clientScanId: null,
    };
  }

  const ticket = await db.getTicketById(ticketId);
  if (!ticket || ticket.eventId !== input.eventId || ticket.status === 'CANCELLED') {
    return {
      result: ticket?.status === 'CANCELLED' ? 'CANCELLED' : 'INVALID_QR',
      color: 'RED',
      message:
        ticket?.status === 'CANCELLED'
          ? 'Ingresso cancelado/estornado.'
          : 'Ingresso não encontrado para este evento.',
      ticketId,
      ownerName: ticket?.ownerName ?? null,
      sectorName: ticket?.sectorName ?? null,
      pricingTier: ticket?.pricingTier ?? null,
      clientScanId: null,
    };
  }

  if (transferVersion !== ticket.transferVersion) {
    return {
      result: 'TRANSFERRED',
      color: 'RED',
      message: 'QR transferido/invalidado.',
      ticketId: ticket.ticketId,
      ownerName: ticket.ownerName,
      sectorName: ticket.sectorName,
      pricingTier: ticket.pricingTier,
      clientScanId: null,
    };
  }

  if (!verifyTotpCode(ticket.totpSecret, code, nowMs, 1)) {
    return {
      result: 'EXPIRED_QR',
      color: 'RED',
      message: 'QR expirado — tente novamente.',
      ticketId: ticket.ticketId,
      ownerName: ticket.ownerName,
      sectorName: ticket.sectorName,
      pricingTier: ticket.pricingTier,
      clientScanId: null,
    };
  }

  if (ticket.sectorId !== input.gateSectorId) {
    return {
      result: 'WRONG_SECTOR',
      color: 'YELLOW',
      message: `Setor incorreto — válido para ${ticket.sectorName}.`,
      ticketId: ticket.ticketId,
      ownerName: ticket.ownerName,
      sectorName: ticket.sectorName,
      pricingTier: ticket.pricingTier,
      clientScanId: null,
    };
  }

  if (ticket.status === 'CHECKED_IN' || ticket.status === 'CONFLICT_FLAGGED') {
    const timeLabel = ticket.checkedInAt ? formatHourMinute(ticket.checkedInAt) : '';
    const gateLabel = ticket.checkedInGate ?? 'outro portão';
    return {
      result: 'ALREADY_USED',
      color: 'RED',
      message: timeLabel
        ? `Já utilizado às ${timeLabel} no ${gateLabel}.`
        : `Já utilizado no ${gateLabel}.`,
      ticketId: ticket.ticketId,
      ownerName: ticket.ownerName,
      sectorName: ticket.sectorName,
      pricingTier: ticket.pricingTier,
      clientScanId: null,
    };
  }

  const clientScanId = generateUuidV4();
  await db.markTicketCheckedInAndEnqueue({
    clientScanId,
    eventId: input.eventId,
    ticketId: ticket.ticketId,
    gateName: input.gateName,
    gateSectorId: input.gateSectorId,
    scannedAt: new Date(nowMs).toISOString(),
  });

  return {
    result: 'APPROVED',
    color: 'GREEN',
    message: 'Entrada liberada!',
    ticketId: ticket.ticketId,
    ownerName: ticket.ownerName,
    sectorName: ticket.sectorName,
    pricingTier: ticket.pricingTier,
    clientScanId,
  };
}
