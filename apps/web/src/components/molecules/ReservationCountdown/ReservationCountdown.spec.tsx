import { act, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ReservationCountdown } from './ReservationCountdown';

describe('ReservationCountdown', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-06-01T12:00:00.000Z'));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('renders MM:SS and invokes onExpire when reaching zero', () => {
    const onExpire = vi.fn();
    render(<ReservationCountdown expiresAtIso="2026-06-01T12:00:03.000Z" onExpire={onExpire} />);

    expect(screen.getByText('00:03')).toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(3000);
    });

    expect(screen.getByText('00:00')).toBeInTheDocument();
    expect(screen.getByText('Reserva expirada')).toBeInTheDocument();
    expect(onExpire).toHaveBeenCalledTimes(1);
  });
});
