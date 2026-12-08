'use client';

import { useEffect, useRef, useState, type ReactElement } from 'react';
import { createBem } from '@/utils/bem';
import styles from './ReservationCountdown.module.scss';
import type { IReservationCountdownProps } from './props';

const bem = createBem(styles, 'reservation-countdown');
const WARNING_THRESHOLD_SECONDS = 120;

function computeRemainingSeconds(expiresAtIso: string): number {
  const expiresMs = new Date(expiresAtIso).getTime();
  if (Number.isNaN(expiresMs)) {
    return 0;
  }
  return Math.max(0, Math.ceil((expiresMs - Date.now()) / 1000));
}

function formatMmSs(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

export function ReservationCountdown({
  expiresAtIso,
  onExpire,
}: IReservationCountdownProps): ReactElement {
  const [remainingSeconds, setRemainingSeconds] = useState<number>(() =>
    computeRemainingSeconds(expiresAtIso),
  );
  const hasNotifiedExpireRef = useRef<boolean>(false);

  useEffect(() => {
    hasNotifiedExpireRef.current = false;
    setRemainingSeconds(computeRemainingSeconds(expiresAtIso));

    const timer = window.setInterval(() => {
      const next = computeRemainingSeconds(expiresAtIso);
      setRemainingSeconds(next);
      if (next === 0 && !hasNotifiedExpireRef.current) {
        hasNotifiedExpireRef.current = true;
        onExpire?.();
      }
    }, 1000);

    return () => {
      window.clearInterval(timer);
    };
  }, [expiresAtIso, onExpire]);

  const isExpired = remainingSeconds === 0;
  const isWarning = !isExpired && remainingSeconds <= WARNING_THRESHOLD_SECONDS;
  const rootClassName = bem.block({
    warning: isWarning,
    expired: isExpired,
  });
  const labelClassName = bem.element('label');
  const timerClassName = bem.element('timer');
  const formattedTime = formatMmSs(remainingSeconds);
  const labelText = isExpired ? 'Reserva expirada' : 'Tempo restante da reserva';

  return (
    <div className={rootClassName} role="timer" aria-live="polite">
      <span className={labelClassName}>{labelText}</span>
      <strong className={timerClassName}>{formattedTime}</strong>
    </div>
  );
}
