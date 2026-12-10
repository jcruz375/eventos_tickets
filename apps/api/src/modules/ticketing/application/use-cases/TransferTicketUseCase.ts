import { randomUUID } from 'node:crypto';
import { toTicketOutput, type ITicketOutput } from '@/modules/ticketing/application/dtos/types.js';
import type { ITicketingCatalogPort } from '@/modules/ticketing/application/ports/ITicketingCatalogPort.js';
import type { ITicketingIdentityPort } from '@/modules/ticketing/application/ports/ITicketingIdentityPort.js';
import type { ITotpSecretProtector } from '@/modules/ticketing/application/ports/ITotpSecretProtector.js';
import { EventCpfQuota } from '@/modules/ticketing/domain/entities/EventCpfQuota.js';
import { CpfLimitExceededError } from '@/modules/ticketing/domain/errors/CpfLimitExceededError.js';
import { EventSalesNotOpenError } from '@/modules/ticketing/domain/errors/EventSalesNotOpenError.js';
import { InvalidReservationRequestError } from '@/modules/ticketing/domain/errors/InvalidReservationRequestError.js';
import { RecipientNotFoundError } from '@/modules/ticketing/domain/errors/RecipientNotFoundError.js';
import { SelfTransferNotAllowedError } from '@/modules/ticketing/domain/errors/SelfTransferNotAllowedError.js';
import { TicketCannotBeTransferredError } from '@/modules/ticketing/domain/errors/TicketCannotBeTransferredError.js';
import { TicketNotFoundError } from '@/modules/ticketing/domain/errors/TicketNotFoundError.js';
import { TicketNotOwnedError } from '@/modules/ticketing/domain/errors/TicketNotOwnedError.js';
import { TransferCutoffPassedError } from '@/modules/ticketing/domain/errors/TransferCutoffPassedError.js';
import type { IEventCpfQuotaRepository } from '@/modules/ticketing/domain/repositories/IEventCpfQuotaRepository.js';
import type { ITicketRepository } from '@/modules/ticketing/domain/repositories/ITicketRepository.js';
import type { ITicketTransferRepository } from '@/modules/ticketing/domain/repositories/ITicketTransferRepository.js';
import type { IUnitOfWork } from '@/shared/application/IUnitOfWork.js';
import type { IOutboxRepository } from '@/shared/application/IOutboxRepository.js';
import { hashCpf } from '@/shared/infrastructure/crypto/hmac.js';

export interface ITransferTicketInput {
  actorUserId: string;
  ticketId: string;
  recipientEmail?: string;
  recipientCpf?: string;
}

export class TransferTicketUseCase {
  public constructor(
    private readonly ticketRepository: ITicketRepository,
    private readonly ticketTransferRepository: ITicketTransferRepository,
    private readonly eventCpfQuotaRepository: IEventCpfQuotaRepository,
    private readonly catalogPort: ITicketingCatalogPort,
    private readonly identityPort: ITicketingIdentityPort,
    private readonly totpSecretProtector: ITotpSecretProtector,
    private readonly outboxRepository: IOutboxRepository,
    private readonly unitOfWork: IUnitOfWork,
    private readonly cpfHashPepper: string,
    private readonly nowProvider: () => Date = () => new Date(),
  ) {}

  public async execute(input: ITransferTicketInput): Promise<ITicketOutput> {
    const email = input.recipientEmail?.trim().toLowerCase();
    const cpfDigits = input.recipientCpf?.replace(/\D/g, '');

    if (!email && !cpfDigits) {
      throw new InvalidReservationRequestError('Informe o e-mail ou CPF do destinatário.');
    }

    const recipient = email
      ? await this.identityPort.findUserIdentityByEmail(email)
      : await this.identityPort.findUserIdentityByCpfHash(
          hashCpf(cpfDigits as string, this.cpfHashPepper),
        );

    if (!recipient) {
      throw new RecipientNotFoundError();
    }

    if (recipient.id === input.actorUserId) {
      throw new SelfTransferNotAllowedError();
    }

    const sender = await this.identityPort.findUserIdentityById(input.actorUserId);
    const now = this.nowProvider();

    const updatedTicket = await this.unitOfWork.run(async (tx) => {
      const ticket = await this.ticketRepository.findByIdForUpdate(input.ticketId, tx);
      if (!ticket) {
        throw new TicketNotFoundError(input.ticketId);
      }

      if (ticket.ownerId !== input.actorUserId) {
        throw new TicketNotOwnedError(input.ticketId);
      }

      if (ticket.status !== 'ACTIVE') {
        throw new TicketCannotBeTransferredError(ticket.id, ticket.status);
      }

      const policy = await this.catalogPort.findEventReservationPolicy(ticket.eventId, tx);
      if (!policy) {
        throw new EventSalesNotOpenError(ticket.eventId);
      }

      const cutoffMs = policy.startsAt.getTime() - policy.transferCutoffHours * 3_600_000;
      if (now.getTime() > cutoffMs) {
        throw new TransferCutoffPassedError(ticket.eventId, policy.transferCutoffHours);
      }

      const senderCpfHash = ticket.ownerCpfHash;
      const recipientCpfHash = recipient.cpfHash;

      const sortedHashes = [senderCpfHash, recipientCpfHash].sort((a, b) => a.localeCompare(b));
      const firstQuota = await this.eventCpfQuotaRepository.ensureAndLock(
        ticket.eventId,
        sortedHashes[0] as string,
        tx,
      );
      const secondQuota =
        sortedHashes[0] === sortedHashes[1]
          ? firstQuota
          : await this.eventCpfQuotaRepository.ensureAndLock(
              ticket.eventId,
              sortedHashes[1] as string,
              tx,
            );

      const senderQuota = firstQuota.cpfHash === senderCpfHash ? firstQuota : secondQuota;
      const recipientQuota = firstQuota.cpfHash === recipientCpfHash ? firstQuota : secondQuota;

      if (recipientQuota.totalCount + 1 > policy.maxTicketsPerCpf) {
        throw new CpfLimitExceededError(policy.maxTicketsPerCpf, recipientQuota.totalCount);
      }

      senderQuota.refundOwned(1);
      const updatedRecipientQuota = new EventCpfQuota({
        eventId: recipientQuota.eventId,
        cpfHash: recipientQuota.cpfHash,
        reservedCount: recipientQuota.reservedCount,
        ownedCount: recipientQuota.ownedCount + 1,
      });

      await this.eventCpfQuotaRepository.save(senderQuota, tx);
      await this.eventCpfQuotaRepository.save(updatedRecipientQuota, tx);

      const newTotpSecretEncrypted = this.totpSecretProtector.generateAndEncrypt();
      ticket.transferTo({
        newOwnerId: recipient.id,
        newOwnerCpfHash: recipient.cpfHash,
        newOwnerName: recipient.name,
        newTotpSecretEncrypted,
      });

      await this.ticketRepository.updateMany([ticket], tx);
      await this.ticketTransferRepository.save(
        {
          id: randomUUID(),
          ticketId: ticket.id,
          fromUserId: input.actorUserId,
          toUserId: recipient.id,
          toCpfHash: recipient.cpfHash,
          transferVersion: ticket.transferVersion,
          createdAt: now,
        },
        tx,
      );

      await this.outboxRepository.save(
        [
          {
            aggregateType: 'ticket',
            aggregateId: ticket.id,
            eventType: 'ticket.transferred',
            payload: {
              ticketId: ticket.id,
              eventId: ticket.eventId,
              eventTitle: policy.title,
              fromUserId: input.actorUserId,
              fromEmail: sender?.email ?? '',
              fromName: sender?.name ?? '',
              toUserId: recipient.id,
              toEmail: recipient.email,
              toName: recipient.name,
              transferVersion: ticket.transferVersion,
            },
            occurredAt: now,
          },
        ],
        tx,
      );

      return ticket;
    });

    return toTicketOutput(updatedTicket);
  }
}
