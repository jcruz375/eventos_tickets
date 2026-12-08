import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { BaseBadge } from './BaseBadge';

describe('BaseBadge', () => {
  it('renders label with variant', () => {
    render(<BaseBadge label="Vendas Abertas" variant="success" />);
    expect(screen.getByText('Vendas Abertas')).toBeInTheDocument();
  });
});
