'use client';

import { useState, type FormEvent, type ReactElement } from 'react';
import type { IOrganizerLiveDashboardProps } from '@/components/organisms/OrganizerLiveDashboard/props';
import { createBem } from '@/utils/bem';
import styles from './OrganizerLiveDashboard.module.scss';

const bem = createBem(styles, 'organizer-live-dashboard');

export function OrganizerLiveDashboard({
  eventTitle,
  metrics,
  conflicts = [],
  onPublishAnnouncement,
  isPublishing = false,
}: IOrganizerLiveDashboardProps): ReactElement {
  const [message, setMessage] = useState('');

  const abandonmentPercent = `${(metrics.abandonmentRate * 100).toFixed(1)}%`;

  const handleSubmit = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    const trimmed = message.trim();
    if (!trimmed) {
      return;
    }
    await onPublishAnnouncement(trimmed);
    setMessage('');
  };

  return (
    <section className={bem.block()} aria-label="Dashboard ao Vivo do Organizador">
      <h2 className={bem.element('title')}>Ao Vivo — {eventTitle}</h2>

      <div className={bem.element('grid')}>
        <div className={bem.element('card')}>
          <span className={bem.element('label')}>Vendas / min</span>
          <strong className={bem.element('value')}>{metrics.salesPerMinute}</strong>
        </div>
        <div className={bem.element('card')}>
          <span className={bem.element('label')}>Tamanho da fila</span>
          <strong className={bem.element('value')}>{metrics.queueSize}</strong>
        </div>
        <div className={bem.element('card')}>
          <span className={bem.element('label')}>Estoque em carrinhos</span>
          <strong className={bem.element('value')}>{metrics.reservedStockCount}</strong>
        </div>
        <div className={bem.element('card')}>
          <span className={bem.element('label')}>Taxa de abandono</span>
          <strong className={bem.element('value')}>{abandonmentPercent}</strong>
        </div>
      </div>

      <form className={bem.element('form')} onSubmit={(e) => void handleSubmit(e)}>
        <input
          type="text"
          className={bem.element('input')}
          placeholder="Enviar aviso em tempo real para a fila..."
          value={message}
          onChange={(e) => setMessage(e.target.value)}
        />
        <button type="submit" className={bem.element('submit')} disabled={isPublishing}>
          {isPublishing ? 'Enviando...' : 'Publicar aviso'}
        </button>
      </form>

      {conflicts.length > 0 ? (
        <div className={bem.element('conflicts')} role="alert">
          <h3 className={bem.element('conflicts-title')}>
            Alertas de Conflito Offline ({conflicts.length})
          </h3>
          {conflicts.map((conflict) => (
            <div key={conflict.id} className={bem.element('conflict-item')}>
              Ingresso {conflict.ticketId.slice(0, 8)} — {conflict.firstGate} vs{' '}
              {conflict.secondGate}
            </div>
          ))}
        </div>
      ) : null}
    </section>
  );
}
