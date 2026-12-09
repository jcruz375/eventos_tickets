'use client';

import Link from 'next/link';
import type { ReactElement } from 'react';
import { BaseAlert } from '@/components/atoms/BaseAlert';
import { TicketWalletCard } from '@/components/organisms/TicketWalletCard';
import { useMyTicketsQuery } from '@/hooks/queries/useCheckoutQueries';
import { useSessionStore } from '@/stores/session';
import { createBem } from '@/utils/bem';
import styles from './TicketWalletView.module.scss';

const bem = createBem(styles, 'ticket-wallet-view');

export function TicketWalletView(): ReactElement {
  const isAuthenticated = useSessionStore((s) => s.IS_AUTHENTICATED);
  const isHydrated = useSessionStore((s) => s.IS_HYDRATED);
  const ticketsQuery = useMyTicketsQuery(isAuthenticated);

  const rootClassName = bem.block();
  const titleClassName = bem.element('title');
  const gridClassName = bem.element('grid');
  const emptyClassName = bem.element('empty');

  if (!isHydrated) {
    return (
      <section className={rootClassName}>
        <p className={emptyClassName}>Carregando sessão...</p>
      </section>
    );
  }

  if (!isAuthenticated) {
    return (
      <section className={rootClassName}>
        <BaseAlert variant="warning" message="Faça login para visualizar seus ingressos." />
        <Link href="/login">Ir para o login</Link>
      </section>
    );
  }

  if (ticketsQuery.isLoading) {
    return (
      <section className={rootClassName}>
        <h1 className={titleClassName}>Meus Ingressos</h1>
        <p className={emptyClassName}>Carregando carteira digital...</p>
      </section>
    );
  }

  if (ticketsQuery.isError) {
    return (
      <section className={rootClassName}>
        <h1 className={titleClassName}>Meus Ingressos</h1>
        <BaseAlert variant="danger" message="Não foi possível carregar seus ingressos." />
      </section>
    );
  }

  const tickets = ticketsQuery.data?.myTickets ?? [];
  const cardNodes = tickets.map((ticket) => (
    <TicketWalletCard
      key={ticket.id}
      id={ticket.id}
      eventTitle={ticket.eventTitle}
      eventVenueName={ticket.eventVenueName}
      eventStartsAt={ticket.eventStartsAt}
      sectorName={ticket.sectorName}
      seatCode={ticket.seatCode ?? null}
      ownerName={ticket.ownerName}
      pricingTier={ticket.pricingTier}
      status={ticket.status}
      transferVersion={ticket.transferVersion}
    />
  ));

  return (
    <section className={rootClassName}>
      <h1 className={titleClassName}>Meus Ingressos</h1>
      {tickets.length === 0 ? (
        <p className={emptyClassName}>Você ainda não possui ingressos emitidos.</p>
      ) : (
        <div className={gridClassName}>{cardNodes}</div>
      )}
    </section>
  );
}
