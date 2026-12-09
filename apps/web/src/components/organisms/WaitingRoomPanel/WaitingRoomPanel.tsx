'use client';

import type { ReactElement } from 'react';
import type { IWaitingRoomPanelProps } from '@/components/organisms/WaitingRoomPanel/props';
import { createBem } from '@/utils/bem';
import styles from './WaitingRoomPanel.module.scss';

const bem = createBem(styles, 'waiting-room-panel');

const PHASE_LABELS: Record<IWaitingRoomPanelProps['phase'], string> = {
  NOT_JOINED: 'Fora da fila',
  WAITING_ROOM: 'Sala de Espera',
  IN_QUEUE: 'Na Fila Virtual',
  ADMITTED: 'Acesso Liberado',
};

const CONNECTION_LABELS: Record<NonNullable<IWaitingRoomPanelProps['connectionStatus']>, string> = {
  IDLE: 'Aguardando conexão',
  CONNECTING: 'Conectando ao vivo...',
  CONNECTED: 'Conectado ao vivo',
  RECONNECTING: 'Reconectando...',
};

export function WaitingRoomPanel({
  eventTitle,
  venueName,
  salesOpenAtLabel,
  phase,
  position,
  totalInQueue,
  etaSeconds,
  announcements,
  connectionStatus = 'IDLE',
  isAuthenticated = true,
  onJoinQueue,
  isJoining = false,
}: IWaitingRoomPanelProps): ReactElement {
  const phaseLabel = PHASE_LABELS[phase];
  const connectionLabel = CONNECTION_LABELS[connectionStatus];
  const positionText = position !== null ? `#${position}` : '—';
  const etaText = etaSeconds !== null ? `${etaSeconds}s` : '—';
  const showJoinButton = phase === 'NOT_JOINED';
  const buttonLabel = isAuthenticated
    ? isJoining
      ? 'Entrando...'
      : 'Entrar na Sala de Espera'
    : 'Fazer login para entrar na fila';

  const progressPercent =
    phase === 'IN_QUEUE' && position !== null && totalInQueue > 0
      ? Math.max(8, Math.min(95, Math.round(((totalInQueue - position + 1) / totalInQueue) * 100)))
      : 0;

  return (
    <section className={bem.block()} aria-label="Sala de Espera e Fila Virtual">
      <div className={bem.element('header')}>
        <div>
          <h2 className={bem.element('title')}>{eventTitle}</h2>
          {venueName || salesOpenAtLabel ? (
            <p className={bem.element('subtitle')}>
              {[venueName, salesOpenAtLabel ? `Abertura: ${salesOpenAtLabel}` : null]
                .filter(Boolean)
                .join(' · ')}
            </p>
          ) : null}
        </div>
        <div className={bem.element('badges')}>
          <span className={bem.element('badge')}>{phaseLabel}</span>
          <span
            className={bem.element('live', {
              connected: connectionStatus === 'CONNECTED',
            })}
          >
            {connectionLabel}
          </span>
        </div>
      </div>

      {phase === 'WAITING_ROOM' && (
        <p className={bem.element('notice')}>
          Você está na sala de espera. Quando as vendas abrirem, sua posição será sorteada de forma
          justa automaticamente. Não feche esta aba.
        </p>
      )}

      {phase === 'IN_QUEUE' && (
        <>
          <p className={bem.element('notice')}>
            Você está na fila virtual. Assim que chegar a sua vez, o mapa de assentos será liberado
            automaticamente.
          </p>
          <div className={bem.element('progress-track')} aria-label="Progresso na fila">
            <div
              className={bem.element('progress-fill')}
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </>
      )}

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
          {buttonLabel}
        </button>
      )}
    </section>
  );
}
