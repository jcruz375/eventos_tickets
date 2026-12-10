'use client';

import { useParams } from 'next/navigation';
import { useState } from 'react';
import styles from './antifraud.module.scss';

interface IFraudSignalItem {
  id: string;
  orderId: string;
  signalType: string;
  score: number;
  status: 'OPEN' | 'REVIEWED' | 'DISMISSED' | 'CANCELLED';
  createdAt: string;
}

export default function OrganizerAntifraudPage() {
  const params = useParams<{ id: string }>();
  const eventId = params?.id ?? '';
  const [signals, setSignals] = useState<IFraudSignalItem[]>([]);
  const [isLoading] = useState(false);

  const handleDecision = (signalId: string, decision: 'DISMISSED' | 'CANCELLED'): void => {
    setSignals((prev) =>
      prev.map((item) => (item.id === signalId ? { ...item, status: decision } : item)),
    );
  };

  return (
    <main className={styles['antifraud-page']}>
      <header className={styles['antifraud-page__header']}>
        <h1 className={styles['antifraud-page__title']}>Revisão Antifraude</h1>
        <p className={styles['antifraud-page__subtitle']}>Evento: {eventId}</p>
      </header>

      {isLoading ? (
        <p className={styles['antifraud-page__empty']}>Carregando sinais de fraude...</p>
      ) : signals.length === 0 ? (
        <p className={styles['antifraud-page__empty']}>
          Nenhum pedido sinalizado (FLAGGED) no momento.
        </p>
      ) : (
        <ul className={styles['antifraud-page__list']}>
          {signals.map((signal) => (
            <li key={signal.id} className={styles['antifraud-page__card']}>
              <div className={styles['antifraud-page__card-info']}>
                <strong>Pedido: {signal.orderId}</strong>
                <span>Sinal: {signal.signalType}</span>
                <span>Score: {signal.score}/100</span>
                <span>Status: {signal.status}</span>
              </div>
              <div className={styles['antifraud-page__actions']}>
                <button
                  type="button"
                  className={`${styles['antifraud-page__button']} ${styles['antifraud-page__button--approve']}`}
                  onClick={() => handleDecision(signal.id, 'DISMISSED')}
                >
                  Aprovar Pedido
                </button>
                <button
                  type="button"
                  className={`${styles['antifraud-page__button']} ${styles['antifraud-page__button--cancel']}`}
                  onClick={() => handleDecision(signal.id, 'CANCELLED')}
                >
                  Cancelar Pedido
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
