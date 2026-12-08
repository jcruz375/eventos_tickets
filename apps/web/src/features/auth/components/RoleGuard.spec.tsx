import { UserRole } from '@eventos/graphql';
import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useSessionStore } from '@/stores/session';
import { RoleGuard } from './RoleGuard';

const mockReplace = vi.fn();

vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: mockReplace }),
  usePathname: () => '/organizer',
}));

describe('RoleGuard', () => {
  beforeEach(() => {
    mockReplace.mockReset();
    useSessionStore.setState({
      USER: null,
      IS_AUTHENTICATED: false,
      IS_HYDRATED: false,
    });
  });

  it('shows validating alert while session is not hydrated', () => {
    render(
      <RoleGuard allowedRoles={[UserRole.Organizer]}>
        <span>Painel secreto</span>
      </RoleGuard>,
    );

    expect(screen.getByText('Validando sua sessão...')).toBeInTheDocument();
    expect(screen.queryByText('Painel secreto')).not.toBeInTheDocument();
  });

  it('redirects guests to /login?next=/organizer', () => {
    useSessionStore.setState({ USER: null, IS_AUTHENTICATED: false, IS_HYDRATED: true });

    render(
      <RoleGuard allowedRoles={[UserRole.Organizer]}>
        <span>Painel secreto</span>
      </RoleGuard>,
    );

    expect(mockReplace).toHaveBeenCalledWith('/login?next=%2Forganizer');
  });

  it('blocks users without the required role', () => {
    useSessionStore.setState({
      USER: {
        id: '1',
        name: 'Maria',
        email: 'maria@example.com',
        cpfMasked: '***.456.789-**',
        role: UserRole.Buyer,
        createdAt: '2026-01-01T00:00:00.000Z',
      },
      IS_AUTHENTICATED: true,
      IS_HYDRATED: true,
    });

    render(
      <RoleGuard allowedRoles={[UserRole.Organizer]}>
        <span>Painel secreto</span>
      </RoleGuard>,
    );

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Sua conta não possui permissão para acessar esta área.',
    );
    expect(screen.queryByText('Painel secreto')).not.toBeInTheDocument();
  });

  it('renders children when user has an allowed role', () => {
    useSessionStore.setState({
      USER: {
        id: '2',
        name: 'João',
        email: 'joao@example.com',
        cpfMasked: '***.456.789-**',
        role: UserRole.Organizer,
        createdAt: '2026-01-01T00:00:00.000Z',
      },
      IS_AUTHENTICATED: true,
      IS_HYDRATED: true,
    });

    render(
      <RoleGuard allowedRoles={[UserRole.Organizer]}>
        <span>Painel secreto</span>
      </RoleGuard>,
    );

    expect(screen.getByText('Painel secreto')).toBeInTheDocument();
  });
});
