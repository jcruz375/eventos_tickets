import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { BaseCard } from './BaseCard';

describe('BaseCard', () => {
  it('renders title, subtitle and children', () => {
    render(
      <BaseCard title="Entrar" subtitle="Acesse sua conta">
        <span>conteúdo</span>
      </BaseCard>,
    );

    expect(screen.getByRole('heading', { name: 'Entrar' })).toBeInTheDocument();
    expect(screen.getByText('Acesse sua conta')).toBeInTheDocument();
    expect(screen.getByText('conteúdo')).toBeInTheDocument();
  });

  it('omits the header when there is no title', () => {
    render(
      <BaseCard>
        <span>apenas corpo</span>
      </BaseCard>,
    );

    expect(screen.queryByRole('heading')).not.toBeInTheDocument();
    expect(screen.getByText('apenas corpo')).toBeInTheDocument();
  });

  it('applies the padding modifier', () => {
    const { container } = render(
      <BaseCard padding="lg">
        <span>x</span>
      </BaseCard>,
    );

    expect(container.firstElementChild?.className).toContain('base-card--padding-lg');
  });
});
