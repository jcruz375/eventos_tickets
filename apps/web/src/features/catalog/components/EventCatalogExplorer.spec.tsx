import { EventStatus } from '@eventos/graphql';
import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { EventCatalogExplorer } from './EventCatalogExplorer';

vi.mock('@/hooks/queries/useCatalogQueries', () => ({
  usePublicEventsQuery: () => ({
    isLoading: false,
    isError: false,
    data: {
      events: {
        total: 1,
        page: 1,
        limit: 12,
        totalPages: 1,
        items: [
          {
            id: 'evt-1',
            title: 'Festival de Jazz',
            slug: 'festival-de-jazz',
            venueName: 'Parque Ibirapuera',
            status: EventStatus.Published,
            coverImageUrl: null,
            salesOpenAt: '2026-06-01T12:00:00.000Z',
            startsAt: '2026-07-01T20:00:00.000Z',
            sectors: [],
          },
        ],
      },
    },
  }),
}));

describe('EventCatalogExplorer', () => {
  it('renders hydrated events list', () => {
    render(<EventCatalogExplorer />);
    expect(screen.getByText('Próximos Eventos')).toBeInTheDocument();
    expect(screen.getByText('Festival de Jazz')).toBeInTheDocument();
  });
});
