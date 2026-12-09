import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { WaitingRoomPanel } from '@/components/organisms/WaitingRoomPanel';

describe('WaitingRoomPanel', () => {
  it('renders queue position, ETA, announcements and handles join click', () => {
    const handleJoin = vi.fn();

    render(
      <WaitingRoomPanel
        eventTitle="Festival @eventos"
        phase="IN_QUEUE"
        position={12}
        totalInQueue={150}
        etaSeconds={30}
        announcements={[
          {
            id: 'ann-1',
            eventId: 'evt-1',
            authorId: 'org-1',
            message: 'Setor Pista com 40% disponível',
            createdAt: '2026-12-08T20:00:00.000Z',
          },
        ]}
        onJoinQueue={handleJoin}
      />,
    );

    expect(screen.getByText('Festival @eventos')).toBeInTheDocument();
    expect(screen.getByText('Na Fila Virtual')).toBeInTheDocument();
    expect(screen.getByText('#12')).toBeInTheDocument();
    expect(screen.getByText('150')).toBeInTheDocument();
    expect(screen.getByText('30s')).toBeInTheDocument();
    expect(screen.getByText('Setor Pista com 40% disponível')).toBeInTheDocument();
  });

  it('shows join button when phase is NOT_JOINED', () => {
    const handleJoin = vi.fn();
    render(
      <WaitingRoomPanel
        eventTitle="Festival @eventos"
        phase="NOT_JOINED"
        position={null}
        totalInQueue={0}
        etaSeconds={null}
        announcements={[]}
        onJoinQueue={handleJoin}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: /entrar na sala de espera/i }));
    expect(handleJoin).toHaveBeenCalledTimes(1);
  });
});
