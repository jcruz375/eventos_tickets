import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { OrganizerLiveDashboard } from '@/components/organisms/OrganizerLiveDashboard';

describe('OrganizerLiveDashboard', () => {
  it('renders live metrics and submits queue announcement', () => {
    const handlePublish = vi.fn();

    render(
      <OrganizerLiveDashboard
        eventTitle="Festival @eventos"
        metrics={{
          eventId: 'evt-1',
          salesPerMinute: 42,
          queueSize: 310,
          reservedStockCount: 85,
          abandonmentRate: 0.125,
          updatedAt: '2026-12-08T20:00:00.000Z',
        }}
        onPublishAnnouncement={handlePublish}
      />,
    );

    expect(screen.getByText('42')).toBeInTheDocument();
    expect(screen.getByText('310')).toBeInTheDocument();
    expect(screen.getByText('85')).toBeInTheDocument();
    expect(screen.getByText('12.5%')).toBeInTheDocument();

    const input = screen.getByPlaceholderText(/enviar aviso em tempo real/i);
    fireEvent.change(input, { target: { value: 'Últimos ingressos de Pista!' } });
    fireEvent.click(screen.getByRole('button', { name: /publicar aviso/i }));

    expect(handlePublish).toHaveBeenCalledWith('Últimos ingressos de Pista!');
  });

  it('renders CONFLICT_OFFLINE alerts when conflicts are present', () => {
    render(
      <OrganizerLiveDashboard
        eventTitle="Festival @eventos"
        metrics={{
          eventId: 'evt-1',
          salesPerMinute: 10,
          queueSize: 0,
          reservedStockCount: 0,
          abandonmentRate: 0,
          updatedAt: '2026-12-08T20:00:00.000Z',
        }}
        conflicts={[
          {
            id: 'c-1',
            eventId: 'evt-1',
            ticketId: '12345678-1111-4111-8111-111111111111',
            firstGate: 'Portão A',
            firstScannedAt: '2026-12-08T20:00:00.000Z',
            secondGate: 'Portão B',
            secondScannedAt: '2026-12-08T20:01:00.000Z',
            detectedAt: '2026-12-08T20:05:00.000Z',
          },
        ]}
        onPublishAnnouncement={vi.fn()}
      />,
    );

    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(screen.getByText(/Alertas de Conflito Offline \(1\)/i)).toBeInTheDocument();
    expect(screen.getByText(/Portão A vs Portão B/i)).toBeInTheDocument();
  });
});
