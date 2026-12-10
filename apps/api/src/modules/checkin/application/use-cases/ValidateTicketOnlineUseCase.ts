import type {
  IValidateTicketOnlineInput,
  IValidateTicketOnlineOutput,
} from '@/modules/checkin/application/dtos/types.js';
import type { ICheckinCatalogPort } from '@/modules/checkin/application/ports/ICheckinCatalogPort.js';
import type { ICheckinTicketingPort } from '@/modules/checkin/application/ports/ICheckinTicketingPort.js';
import { CheckinLog } from '@/modules/checkin/domain/entities/CheckinLog.js';
import { CheckinForbiddenError } from '@/modules/checkin/domain/errors/CheckinForbiddenError.js';
import type { ICheckinLogRepository } from '@/modules/checkin/domain/repositories/ICheckinLogRepository.js';
import { parseQrPayload, verifyTotpCode } from '@/modules/checkin/domain/services/TotpVerifier.js';
import type { IClock } from '@/shared/application/IClock.js';
import type { IUnitOfWork } from '@/shared/application/IUnitOfWork.js';

function formatCheckinTime(date: Date): string {
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${hours}h${minutes}`;
}

export class ValidateTicketOnlineUseCase {
  public constructor(
    private readonly ticketingPort: ICheckinTicketingPort,
    private readonly catalogPort: ICheckinCatalogPort,
    private readonly checkinLogRepository: ICheckinLogRepository,
    private readonly unitOfWork: IUnitOfWork,
    private readonly clock: IClock,
  ) {}

  public async execute(input: IValidateTicketOnlineInput): Promise<IValidateTicketOnlineOutput> {
    if (input.actorRole !== 'STAFF' && input.actorRole !== 'ORGANIZER') {
      throw new CheckinForbiddenError();
    }

    const now = this.clock.now();
    const parsed = parseQrPayload(input.qrPayload);
    if (!parsed) {
      await this.recordLog(input, null, 'INVALID_QR', now);
      return {
        result: 'INVALID_QR',
        color: 'RED',
        message: 'QR Code inválido.',
        ticketId: null,
        ownerName: null,
        sectorName: null,
        pricingTier: null,
        checkedInAt: null,
        checkedInGate: null,
      };
    }

    return this.unitOfWork.run(async (tx) => {
      const ticket = await this.ticketingPort.findTicketForCheckinUpdate(parsed.ticketId, tx);
      if (!ticket || ticket.eventId !== input.eventId) {
        await this.recordLog(input, parsed.ticketId, 'INVALID_QR', now, tx);
        return {
          result: 'INVALID_QR',
          color: 'RED',
          message: 'Ingresso não encontrado para este evento.',
          ticketId: parsed.ticketId,
          ownerName: null,
          sectorName: null,
          pricingTier: null,
          checkedInAt: null,
          checkedInGate: null,
        };
      }

      const sectors = await this.catalogPort.findSectorsByIds([ticket.sectorId]);
      const sectorName = sectors[0]?.name ?? 'Setor';

      if (ticket.status === 'CANCELLED') {
        await this.recordLog(input, ticket.id, 'CANCELLED', now, tx);
        return {
          result: 'CANCELLED',
          color: 'RED',
          message: 'Ingresso cancelado/estornado.',
          ticketId: ticket.id,
          ownerName: ticket.ownerName,
          sectorName,
          pricingTier: ticket.pricingTier,
          checkedInAt: null,
          checkedInGate: null,
        };
      }

      if (parsed.transferVersion !== ticket.transferVersion) {
        await this.recordLog(input, ticket.id, 'TRANSFERRED', now, tx);
        return {
          result: 'TRANSFERRED',
          color: 'RED',
          message: 'QR Code invalidado por transferência.',
          ticketId: ticket.id,
          ownerName: ticket.ownerName,
          sectorName,
          pricingTier: ticket.pricingTier,
          checkedInAt: null,
          checkedInGate: null,
        };
      }

      if (!verifyTotpCode(ticket.totpSecret, parsed.code, now.getTime())) {
        await this.recordLog(input, ticket.id, 'EXPIRED_QR', now, tx);
        return {
          result: 'EXPIRED_QR',
          color: 'RED',
          message: 'QR Code expirado — aguarde o próximo código.',
          ticketId: ticket.id,
          ownerName: ticket.ownerName,
          sectorName,
          pricingTier: ticket.pricingTier,
          checkedInAt: null,
          checkedInGate: null,
        };
      }

      if (ticket.sectorId !== input.gateSectorId) {
        await this.recordLog(input, ticket.id, 'WRONG_SECTOR', now, tx);
        return {
          result: 'WRONG_SECTOR',
          color: 'YELLOW',
          message: `Setor incorreto — válido apenas para ${sectorName}.`,
          ticketId: ticket.id,
          ownerName: ticket.ownerName,
          sectorName,
          pricingTier: ticket.pricingTier,
          checkedInAt: null,
          checkedInGate: null,
        };
      }

      if (ticket.status === 'CHECKED_IN' || ticket.status === 'CONFLICT_FLAGGED') {
        await this.recordLog(input, ticket.id, 'ALREADY_USED', now, tx);
        const timeLabel = ticket.checkedInAt ? formatCheckinTime(ticket.checkedInAt) : '';
        const gateLabel = ticket.checkedInGate ?? 'outro portão';
        return {
          result: 'ALREADY_USED',
          color: 'RED',
          message: timeLabel
            ? `Ingresso já utilizado às ${timeLabel} em ${gateLabel}.`
            : `Ingresso já utilizado em ${gateLabel}.`,
          ticketId: ticket.id,
          ownerName: ticket.ownerName,
          sectorName,
          pricingTier: ticket.pricingTier,
          checkedInAt: ticket.checkedInAt ? ticket.checkedInAt.toISOString() : null,
          checkedInGate: ticket.checkedInGate,
        };
      }

      await this.ticketingPort.applyTicketCheckinState(
        {
          ticketId: ticket.id,
          status: 'CHECKED_IN',
          checkedInAt: now,
          checkedInGate: input.gateName,
        },
        tx,
      );
      await this.recordLog(input, ticket.id, 'APPROVED', now, tx);

      return {
        result: 'APPROVED',
        color: 'GREEN',
        message: 'Entrada liberada.',
        ticketId: ticket.id,
        ownerName: ticket.ownerName,
        sectorName,
        pricingTier: ticket.pricingTier,
        checkedInAt: now.toISOString(),
        checkedInGate: input.gateName,
      };
    });
  }

  private async recordLog(
    input: IValidateTicketOnlineInput,
    ticketId: string | null,
    result: CheckinLog['result'],
    now: Date,
    tx?: Parameters<ICheckinLogRepository['save']>[1],
  ): Promise<void> {
    const log = CheckinLog.create({
      eventId: input.eventId,
      ticketId,
      staffUserId: input.staffUserId,
      gateName: input.gateName,
      result,
      wasOffline: false,
      clientScanId: input.clientScanId,
      scannedAt: now,
      syncedAt: now,
    });
    await this.checkinLogRepository.save(log, tx);
  }
}
