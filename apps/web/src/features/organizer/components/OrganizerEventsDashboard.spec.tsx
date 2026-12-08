import { EventStatus } from '@eventos/graphql';
import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { OrganizerEventsDashboard } from './OrganizerEventsDashboard';

vi.mock('@/hooks/queries/useCatalogQueries', () => ({
  useMyEventsQuery: () => ({
    isLoading: false,
    isError: false,
    data: {
      myEvents: {
        total: 1,
        page: 1,
        limit: 20,
        totalPages: 1,
        items: [
          {
            id: 'evt-1',
            title: 'Turnê Nacional',
            slug: 'turne-nacional',
            venueName: 'Arena SP',
            status: EventStatus.Draft,
            coverImageUrl: null,
            salesOpenAt: '2026-06-01T12:00:00.000Z',
            startsAt: '2026-07-01T20:00:00.000Z',
            sectors: [{ id: 's1', name: 'Pista', kind: 'GENERAL_ADMISSION', capacity: 100 }],
          },
        ],
      },
    },
  }),
}));

describe('OrganizerEventsDashboard', () => {
  it('renders organizer events and create link', () => {
    render(<OrganizerEventsDashboard />);
    expect(screen.getByText('Painel do Organizador')).toBeInTheDocument();
    expect(screen.getByText('Turnê Nacional')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: '+ Criar Evento' })).toHaveAttribute(
      'href',
      '/organizer/events/new',
    );
  });
});
