import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { TheHeader } from './TheHeader';

describe('TheHeader', () => {
  it('shows login and register links for guests', () => {
    render(<TheHeader user={null} />);

    expect(screen.getByRole('link', { name: 'Entrar' })).toHaveAttribute('href', '/login');
    expect(screen.getByRole('link', { name: 'Cadastrar' })).toHaveAttribute('href', '/register');
    expect(screen.queryByRole('button', { name: 'Sair' })).not.toBeInTheDocument();
  });

  it('shows user, role label and logout for authenticated users', async () => {
    const user = userEvent.setup();
    const handleLogout = vi.fn();

    render(<TheHeader user={{ name: 'Maria Silva', role: 'BUYER' }} onLogout={handleLogout} />);

    expect(screen.getByText('Maria Silva')).toBeInTheDocument();
    expect(screen.getByText('Comprador')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Painel do Organizador' })).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Sair' }));
    expect(handleLogout).toHaveBeenCalledTimes(1);
  });

  it('shows the organizer panel link only for organizers', () => {
    render(<TheHeader user={{ name: 'João', role: 'ORGANIZER' }} />);

    expect(screen.getByRole('link', { name: 'Painel do Organizador' })).toHaveAttribute(
      'href',
      '/organizer',
    );
  });

  it('shows a loading status instead of session actions', () => {
    render(<TheHeader user={null} isLoading />);

    expect(screen.getByText('Carregando sessão...')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Entrar' })).not.toBeInTheDocument();
  });
});
