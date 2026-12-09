'use client';

import type { ReactElement } from 'react';
import { createBem } from '@/utils/bem';
import type { IWaitingRoomPanelProps } from '@/components/organisms/WaitingRoomPanel/props';
import styles from './WaitingRoomPanel.module.scss';

const bem = createBem(styles, 'waiting-room-panel');

const PHASE_LABELS: Record<IWaitingRoomPanelProps['phase'], string> = {
  NOT_JOINED: 'Fora da fila',
  WAITING_ROOM: 'Sala de Espera',
  IN_QUEUE: 'Na Fila Virtual',
  ADMITTED: 'Acesso Liberado',
};

export function WaitingRoomPanel({
  eventTitle,
  phase,
  position,
  totalInQueue,
  etaSeconds,
  announcements,
  onJoinQueue,
  isJoining = false,
}: IWaitingRoomPanelProps): ReactElement {
  const phaseLabel = PHASE_LABELS[phase];
  const positionText = position !== null ? `#${position}` : '—';
  const etaText = etaSeconds !== null ? `${etaSeconds}s` : '—';
  const showJoinButton = phase === 'NOT_JOINED';

  return (
    <section className={bem.block()} aria-label="Sala de Espera e Fila Virtual">
      <div className={bem.element('header')}>
        <h2 className={bem.element('title')}>{eventTitle}</h2>
        <span className={bem.element('badge')}>{phaseLabel}</span>
      </div>

      <div className={bem.element('metrics')}>
        <div className={bem.element('metric')}>
          <span className={bem.element('metric-label')}>Sua posição</span>
          <strong className={bem.element('metric-value')}>{positionText}</strong>
        </div>
        <div className={bem.element('metric')}>
          <span className={bem.element('metric-label')}>Total na fila</span>
          <strong className={bem.element('metric-value')}>{totalInQueue}</strong>
        </div>
        <div className={bem.element('metric')}>
          <span className={bem.element('metric-label')}>Tempo estimado</span>
          <strong className={bem.element('metric-value')}>{etaText}</strong>
        </div>
      </div>

      {announcements.length > 0 && (
        <ul className={bem.element('announcements')} aria-label="Avisos do organizador">
          {announcements.map((item) => (
            <li key={item.id} className={bem.element('announcement')}>
              {item.message}
            </li>
          ))}
        </ul>
      )}

      {showJoinButton && (
        <button
          type="button"
          className={bem.element('action')}
          onClick={onJoinQueue}
          disabled={isJoining}
        >
          {isJoining ? 'Entrando...' : 'Entrar na Sala de Espera'}
        </button>
      )}
    </section>
  );
}
