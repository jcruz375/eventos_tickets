import { UserRole } from '@eventos/graphql';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactElement } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { RegisterForm } from './RegisterForm';

const mockPush = vi.fn();
const mockMutateAsync = vi.fn();

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: mockPush }),
}));

vi.mock('@/hooks/queries/useAuthQueries', () => ({
  useRegisterMutation: () => ({
    mutateAsync: mockMutateAsync,
    isPending: false,
    isError: false,
    error: null,
  }),
}));

function renderWithQuery(ui: ReactElement): void {
  const client = new QueryClient();
  render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);
}

describe('RegisterForm', () => {
  beforeEach(() => {
    mockPush.mockReset();
    mockMutateAsync.mockReset();
  });

  it('validates short password and invalid CPF', async () => {
    const user = userEvent.setup();
    renderWithQuery(<RegisterForm />);

    await user.type(screen.getByLabelText(/Nome completo/i), 'Maria Silva');
    await user.type(screen.getByLabelText(/E-mail/i), 'maria@example.com');
    await user.type(screen.getByLabelText(/CPF/i), '123');
    await user.click(screen.getByRole('button', { name: 'Criar conta' }));

    expect(screen.getByRole('alert')).toHaveTextContent('Informe um CPF com 11 dígitos.');
    expect(mockMutateAsync).not.toHaveBeenCalled();
  });

  it('submits buyer registration and redirects to /', async () => {
    const user = userEvent.setup();
    mockMutateAsync.mockResolvedValueOnce({
      register: {
        user: {
          id: '1',
          name: 'Maria Silva',
          email: 'maria@example.com',
          cpfMasked: '***.982.247-**',
          role: UserRole.Buyer,
          createdAt: '2026-01-01T00:00:00.000Z',
        },
        accessToken: 'at',
        refreshToken: 'rt',
      },
    });

    renderWithQuery(<RegisterForm />);
    await user.type(screen.getByLabelText(/Nome completo/i), 'Maria Silva');
    await user.type(screen.getByLabelText(/E-mail/i), 'maria@example.com');
    await user.type(screen.getByLabelText(/CPF/i), '52998224725');
    await user.type(screen.getByLabelText(/Senha/i), 'senha-forte-123');
    await user.click(screen.getByRole('button', { name: 'Criar conta' }));

    expect(mockMutateAsync).toHaveBeenCalledWith({
      name: 'Maria Silva',
      email: 'maria@example.com',
      cpf: '52998224725',
      password: 'senha-forte-123',
      role: UserRole.Buyer,
    });
    expect(mockPush).toHaveBeenCalledWith('/');
  });
});
