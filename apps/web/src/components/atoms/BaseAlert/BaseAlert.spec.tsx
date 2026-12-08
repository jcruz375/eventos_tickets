import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { BaseAlert } from './BaseAlert';

describe('BaseAlert', () => {
  it('uses role=status for info and success', () => {
    const { rerender } = render(<BaseAlert message="Informativo" />);
    expect(screen.getByRole('status')).toHaveTextContent('Informativo');

    rerender(<BaseAlert message="Salvo" variant="success" />);
    expect(screen.getByRole('status')).toHaveTextContent('Salvo');
  });

  it('uses role=alert for warning and danger', () => {
    const { rerender } = render(<BaseAlert message="Cuidado" variant="warning" />);
    expect(screen.getByRole('alert')).toHaveTextContent('Cuidado');

    rerender(<BaseAlert message="Falhou" variant="danger" />);
    expect(screen.getByRole('alert')).toHaveTextContent('Falhou');
  });

  it('renders the optional title', () => {
    render(<BaseAlert message="Mensagem" title="Título" variant="danger" />);

    expect(screen.getByText('Título')).toBeInTheDocument();
  });
});
