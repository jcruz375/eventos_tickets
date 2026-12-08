import { EventStatus } from '@eventos/graphql';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { EventCard } from './EventCard';

describe('EventCard', () => {
  it('renders event metadata, formatted price and detail link', () => {
    render(
      <EventCard
        title="Show Sinfônico"
        slug="show-sinfonico"
        venueName="Teatro Municipal"
        startsAt="2026-07-01T20:00:00.000Z"
        status={EventStatus.Published}
        minPriceCents={15000}
      />,
    );

    expect(screen.getByText('Show Sinfônico')).toBeInTheDocument();
    expect(screen.getByText('Teatro Municipal')).toBeInTheDocument();
    expect(screen.getByText(/150,00/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ver detalhes' })).toHaveAttribute(
      'href',
      '/events/show-sinfonico',
    );
  });
});
