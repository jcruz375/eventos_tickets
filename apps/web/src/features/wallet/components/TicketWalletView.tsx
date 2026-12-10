'use client';

import Link from 'next/link';
import { useState, type FormEvent, type ReactElement } from 'react';
import { BaseAlert } from '@/components/atoms/BaseAlert';
import { BaseButton } from '@/components/atoms/BaseButton';
import { BaseInput } from '@/components/atoms/BaseInput';
import { TicketWalletCard } from '@/components/organisms/TicketWalletCard';
import { useMyTicketsQuery, useTransferTicketMutation } from '@/hooks/queries/useCheckoutQueries';
import { useSessionStore } from '@/stores/session';
import { createBem } from '@/utils/bem';
import styles from './TicketWalletView.module.scss';

const bem = createBem(styles, 'ticket-wallet-view');

export function TicketWalletView(): ReactElement {
  const isAuthenticated = useSessionStore((s) => s.IS_AUTHENTICATED);
  const isHydrated = useSessionStore((s) => s.IS_HYDRATED);
  const ticketsQuery = useMyTicketsQuery(isAuthenticated);
  const transferMutation = useTransferTicketMutation();

  const [selectedTicketId, setSelectedTicketId] = useState<string | null>(null);
  const [transferMode, setTransferMode] = useState<'EMAIL' | 'CPF'>('EMAIL');
  const [recipientValue, setRecipientValue] = useState<string>('');
  const [transferSuccessMessage, setTransferSuccessMessage] = useState<string | null>(null);

  const rootClassName = bem.block();
  const titleClassName = bem.element('title');
  const gridClassName = bem.element('grid');
  const emptyClassName = bem.element('empty');
  const panelClassName = bem.element('transfer-panel');
  const panelTitleClassName = bem.element('transfer-title');
  const actionsClassName = bem.element('transfer-actions');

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
  const activeTickets = tickets.filter((ticket) => ticket.status === 'ACTIVE');

  const handleOpenTransfer = (ticketId: string): void => {
    setSelectedTicketId(ticketId);
    setRecipientValue('');
    setTransferSuccessMessage(null);
  };

  const handleCancelTransfer = (): void => {
    setSelectedTicketId(null);
    setRecipientValue('');
  };

  const handleTransferSubmit = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    if (!selectedTicketId || !recipientValue.trim()) {
      return;
    }
    await transferMutation.mutateAsync({
      ticketId: selectedTicketId,
      recipientEmail: transferMode === 'EMAIL' ? recipientValue.trim() : undefined,
      recipientCpf: transferMode === 'CPF' ? recipientValue.trim() : undefined,
    });
    setSelectedTicketId(null);
    setRecipientValue('');
    setTransferSuccessMessage('Ingresso transferido com sucesso! O QR anterior foi invalidado.');
  };

  const cardNodes = tickets.map((ticket) => (
    <div key={ticket.id}>
      <TicketWalletCard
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
      {ticket.status === 'ACTIVE' ? (
        <BaseButton
          type="button"
          variant="secondary"
          label="Transferir ingresso"
          onClick={() => handleOpenTransfer(ticket.id)}
        />
      ) : null}
    </div>
  ));

  return (
    <section className={rootClassName}>
      <h1 className={titleClassName}>Meus Ingressos</h1>

      {transferSuccessMessage ? (
        <BaseAlert variant="success" message={transferSuccessMessage} />
      ) : null}

      {tickets.length === 0 ? (
        <p className={emptyClassName}>Você ainda não possui ingressos emitidos.</p>
      ) : (
        <div className={gridClassName}>{cardNodes}</div>
      )}

      {selectedTicketId && activeTickets.some((t) => t.id === selectedTicketId) ? (
        <form className={panelClassName} onSubmit={(e) => void handleTransferSubmit(e)}>
          <h2 className={panelTitleClassName}>Transferência Nominal</h2>
          <BaseAlert
            variant="warning"
            message="A transferência é irreversível e invalida o QR Code atual imediatamente."
          />
          <div className={actionsClassName}>
            <BaseButton
              type="button"
              variant={transferMode === 'EMAIL' ? 'primary' : 'secondary'}
              label="Por E-mail"
              onClick={() => setTransferMode('EMAIL')}
            />
            <BaseButton
              type="button"
              variant={transferMode === 'CPF' ? 'primary' : 'secondary'}
              label="Por CPF"
              onClick={() => setTransferMode('CPF')}
            />
          </div>
          <BaseInput
            id="transfer-recipient"
            name="recipient"
            value={recipientValue}
            onChange={(value) => setRecipientValue(value)}
            placeholder={
              transferMode === 'EMAIL' ? 'E-mail do destinatário' : 'CPF do destinatário'
            }
          />
          {transferMutation.isError ? (
            <BaseAlert variant="danger" message={transferMutation.error.message} />
          ) : null}
          <div className={actionsClassName}>
            <BaseButton
              type="submit"
              label={transferMutation.isPending ? 'Transferindo...' : 'Confirmar transferência'}
              isDisabled={transferMutation.isPending || !recipientValue.trim()}
            />
            <BaseButton
              type="button"
              variant="secondary"
              label="Cancelar"
              onClick={handleCancelTransfer}
            />
          </div>
        </form>
      ) : null}
    </section>
  );
}
