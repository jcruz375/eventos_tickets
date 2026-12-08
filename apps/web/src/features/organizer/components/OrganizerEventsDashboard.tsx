'use client';

import Link from 'next/link';
import type { ReactElement } from 'react';
import { BaseAlert } from '@/components/atoms/BaseAlert';
import { BaseBadge } from '@/components/atoms/BaseBadge';
import {
  EVENT_STATUS_LABELS,
  EVENT_STATUS_VARIANTS,
} from '@/components/organisms/EventCard/constants';
import { useMyEventsQuery } from '@/hooks/queries/useCatalogQueries';
import { createBem } from '@/utils/bem';
import { formatDateTimePtBr } from '@/utils/format';
import styles from './OrganizerEventsDashboard.module.scss';

const bem = createBem(styles, 'organizer-dashboard');

export function OrganizerEventsDashboard(): ReactElement {
  const { data, isLoading, isError } = useMyEventsQuery(1, 20);

  const rootClassName: string = bem.block();
  const headerClassName: string = bem.element('header');
  const titleClassName: string = bem.element('title');
  const newLinkClassName: string = bem.element('new-link');
  const listClassName: string = bem.element('list');
  const cardClassName: string = bem.element('card');
  const cardHeaderClassName: string = bem.element('card-header');
  const cardTitleClassName: string = bem.element('card-title');
  const metaClassName: string = bem.element('meta');
  const actionsClassName: string = bem.element('actions');
  const actionLinkClassName: string = bem.element('action-link');

  const events = data?.myEvents.items ?? [];

  const cards: ReactElement[] = events.map((event) => (
    <article key={event.id} className={cardClassName}>
      <div className={cardHeaderClassName}>
        <h2 className={cardTitleClassName}>{event.title}</h2>
        <BaseBadge
          label={EVENT_STATUS_LABELS[event.status]}
          variant={EVENT_STATUS_VARIANTS[event.status]}
        />
      </div>
      <p className={metaClassName}>{event.venueName}</p>
      <p className={metaClassName}>Início: {formatDateTimePtBr(event.startsAt)}</p>
      <p className={metaClassName}>Setores configurados: {event.sectors.length}</p>
      <div className={actionsClassName}>
        <Link href={`/organizer/events/${event.id}`} className={actionLinkClassName}>
          Gerenciar
        </Link>
        <Link href={`/events/${event.slug}`} className={actionLinkClassName}>
          Ver página pública
        </Link>
      </div>
    </article>
  ));

  let bodyNode: ReactElement;
  if (isError) {
    bodyNode = (
      <BaseAlert variant="danger" message="Não foi possível carregar seus eventos no momento." />
    );
  } else if (isLoading) {
    bodyNode = <p className={metaClassName}>Carregando seus eventos...</p>;
  } else if (events.length === 0) {
    bodyNode = (
      <p className={metaClassName}>
        Você ainda não possui eventos cadastrados. Clique em &ldquo;Criar Evento&rdquo; para
        começar.
      </p>
    );
  } else {
    bodyNode = <div className={listClassName}>{cards}</div>;
  }

  return (
    <section className={rootClassName}>
      <div className={headerClassName}>
        <h1 className={titleClassName}>Painel do Organizador</h1>
        <Link href="/organizer/events/new" className={newLinkClassName}>
          + Criar Evento
        </Link>
      </div>
      {bodyNode}
    </section>
  );
}
