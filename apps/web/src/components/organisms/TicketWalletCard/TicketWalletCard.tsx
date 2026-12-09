'use client';

import { PricingTier, TicketStatus } from '@eventos/graphql';
import type { ReactElement } from 'react';
import { BaseBadge, type TBaseBadgeVariant } from '@/components/atoms/BaseBadge';
import { createBem } from '@/utils/bem';
import { formatDateTimePtBr } from '@/utils/format';
import styles from './TicketWalletCard.module.scss';
import type { ITicketWalletCardProps } from './props';

const bem = createBem(styles, 'ticket-wallet-card');

const STATUS_LABEL_MAP: Record<TicketStatus, string> = {
  [TicketStatus.Active]: 'Ativo',
  [TicketStatus.CheckedIn]: 'Utilizado',
  [TicketStatus.Cancelled]: 'Cancelado',
  [TicketStatus.ConflictFlagged]: 'Em revisão',
};

const STATUS_VARIANT_MAP: Record<TicketStatus, TBaseBadgeVariant> = {
  [TicketStatus.Active]: 'success',
  [TicketStatus.CheckedIn]: 'neutral',
  [TicketStatus.Cancelled]: 'danger',
  [TicketStatus.ConflictFlagged]: 'warning',
};

export function TicketWalletCard({
  id,
  eventTitle,
  eventVenueName,
  eventStartsAt,
  sectorName,
  seatCode,
  ownerName,
  pricingTier,
  status,
  transferVersion,
}: ITicketWalletCardProps): ReactElement {
  const rootClassName = bem.block();
  const headerClassName = bem.element('header');
  const titleClassName = bem.element('title');
  const metaClassName = bem.element('meta');
  const badgesClassName = bem.element('badges');
  const qrBoxClassName = bem.element('qr-box');

  const seatLabel = seatCode ? `${sectorName} · Assento ${seatCode}` : `${sectorName} · Pista`;
  const tierLabel = pricingTier === PricingTier.Half ? 'Meia-entrada' : 'Inteira';
  const statusLabel = STATUS_LABEL_MAP[status];
  const statusVariant = STATUS_VARIANT_MAP[status];

  return (
    <article className={rootClassName}>
      <div className={headerClassName}>
        <h3 className={titleClassName}>{eventTitle}</h3>
        <BaseBadge label={statusLabel} variant={statusVariant} />
      </div>

      <p className={metaClassName}>
        {eventVenueName} · {formatDateTimePtBr(eventStartsAt)}
      </p>
      <p className={metaClassName}>{seatLabel}</p>
      <p className={metaClassName}>Titular: {ownerName}</p>

      <div className={badgesClassName}>
        <BaseBadge label={tierLabel} variant="neutral" />
        <BaseBadge label={`v${transferVersion}`} variant="primary" />
      </div>

      <div className={qrBoxClassName}>
        QR Dinâmico TOTP protegido (#{id.slice(0, 8)}) — disponível no app Mobile para entrada.
      </div>
    </article>
  );
}
