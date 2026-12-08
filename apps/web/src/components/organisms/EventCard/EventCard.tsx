'use client';

import Link from 'next/link';
import type { ReactElement } from 'react';
import { BaseBadge } from '@/components/atoms/BaseBadge';
import { createBem } from '@/utils/bem';
import { formatCurrencyCents, formatDateTimePtBr } from '@/utils/format';
import { EVENT_STATUS_LABELS, EVENT_STATUS_VARIANTS } from './constants';
import styles from './EventCard.module.scss';
import type { IEventCardProps } from './props';

const bem = createBem(styles, 'event-card');

export function EventCard({
  title,
  slug,
  venueName,
  startsAt,
  status,
  coverImageUrl,
  minPriceCents,
}: IEventCardProps): ReactElement {
  const rootClassName: string = bem.block();
  const mediaClassName: string = bem.element('media');
  const imageClassName: string = bem.element('image');
  const placeholderClassName: string = bem.element('placeholder');
  const bodyClassName: string = bem.element('body');
  const headerClassName: string = bem.element('header');
  const titleClassName: string = bem.element('title');
  const metaClassName: string = bem.element('meta');
  const footerClassName: string = bem.element('footer');
  const priceClassName: string = bem.element('price');
  const linkClassName: string = bem.element('link');

  const formattedDate: string = formatDateTimePtBr(startsAt);
  const priceLabel: string =
    typeof minPriceCents === 'number'
      ? `A partir de ${formatCurrencyCents(minPriceCents)}`
      : 'Valores em breve';

  const mediaNode: ReactElement = coverImageUrl ? (
    <img src={coverImageUrl} alt={title} className={imageClassName} />
  ) : (
    <span className={placeholderClassName}>Sem capa</span>
  );

  return (
    <article className={rootClassName}>
      <div className={mediaClassName}>{mediaNode}</div>
      <div className={bodyClassName}>
        <div className={headerClassName}>
          <h3 className={titleClassName}>{title}</h3>
          <BaseBadge label={EVENT_STATUS_LABELS[status]} variant={EVENT_STATUS_VARIANTS[status]} />
        </div>
        <p className={metaClassName}>{venueName}</p>
        <p className={metaClassName}>{formattedDate}</p>
        <div className={footerClassName}>
          <span className={priceClassName}>{priceLabel}</span>
          <Link href={`/events/${slug}`} className={linkClassName}>
            Ver detalhes
          </Link>
        </div>
      </div>
    </article>
  );
}
