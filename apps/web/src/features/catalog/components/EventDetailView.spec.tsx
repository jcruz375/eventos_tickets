import {
  EventStatus,
  SectorAvailabilityStatus,
  SectorKind,
  SvgShapeKind,
  TicketBatchStatus,
} from '@eventos/graphql';
import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { EventDetailView } from './EventDetailView';

vi.mock('next/navigation', () => ({
  useRouter: () => ({
    push: vi.fn(),
  }),
}));

vi.mock('@/hooks/queries/useTicketingQueries', () => ({
  useMyActiveReservationQuery: () => ({
    data: { myActiveReservation: null },
    refetch: vi.fn(),
  }),
  useReserveTicketsMutation: () => ({
    isPending: false,
    mutate: vi.fn(),
  }),
  useCancelReservationMutation: () => ({
    isPending: false,
    mutate: vi.fn(),
  }),
}));

vi.mock('@/hooks/queries/useCatalogQueries', () => ({
  useEventBySlugQuery: () => ({
    isLoading: false,
    isError: false,
    refetch: vi.fn(),
    data: {
      event: {
        id: 'evt-1',
        organizerId: 'org-1',
        title: 'Festival de Verão',
        slug: 'festival-de-verao',
        description: 'Show ao ar livre',
        venueName: 'Arena Sul',
        status: EventStatus.Published,
        coverImageKey: null,
        coverImageUrl: null,
        salesOpenAt: '2026-06-01T12:00:00.000Z',
        startsAt: '2026-07-01T20:00:00.000Z',
        maxTicketsPerCpf: 4,
        transferCutoffHours: 2,
        reservationTtlSeconds: 600,
        maxConcurrentBuyers: 500,
        mapLayout: { width: 800, height: 500, stageLabel: 'PALCO', stageRect: null },
        sectors: [
          {
            id: 'sec-1',
            eventId: 'evt-1',
            name: 'Pista',
            kind: SectorKind.GeneralAdmission,
            capacity: 100,
            halfPriceRatio: 0.4,
            halfPriceQuota: 40,
            halfPriceReservedCount: 0,
            halfPriceSoldCount: 0,
            svgShape: { kind: SvgShapeKind.Rect, x: 50, y: 100, width: 200, height: 100 },
            gridConfig: null,
            availabilitySummary: {
              totalCapacity: 100,
              availableCount: 100,
              reservedCount: 0,
              soldCount: 0,
              halfPriceQuota: 40,
              halfPriceAvailableCount: 40,
              status: SectorAvailabilityStatus.Available,
            },
            batches: [
              {
                id: 'b1',
                sectorId: 'sec-1',
                name: '1º Lote',
                sortOrder: 1,
                priceCents: 10000,
                capacity: 100,
                reservedCount: 0,
                soldCount: 0,
                status: TicketBatchStatus.Active,
                startsAt: null,
                endsAt: null,
              },
            ],
            seats: [],
          },
        ],
      },
    },
  }),
}));

describe('EventDetailView', () => {
  it('renders event hero, rules and 2-level map tab', () => {
    render(<EventDetailView slug="festival-de-verao" />);
    expect(screen.getByText('Festival de Verão')).toBeInTheDocument();
    expect(screen.getByText('Máx. 4 por CPF')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Pista/i })).toBeInTheDocument();
  });
});
