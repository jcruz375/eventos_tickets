import { UserRole } from '@eventos/graphql';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactElement } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { LoginForm } from './LoginForm';

const mockPush = vi.fn();
const mockMutateAsync = vi.fn();
let mockError: Error | null = null;

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: mockPush }),
  useSearchParams: () => new URLSearchParams(),
}));

vi.mock('@/hooks/queries/useAuthQueries', () => ({
  useLoginMutation: () => ({
    mutateAsync: mockMutateAsync,
    isPending: false,
    isError: Boolean(mockError),
    error: mockError,
  }),
}));

function renderWithQuery(ui: ReactElement): void {
  const client = new QueryClient();
  render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);
}

describe('LoginForm', () => {
  beforeEach(() => {
    mockPush.mockReset();
    mockMutateAsync.mockReset();
    mockError = null;
  });

  it('validates empty fields before submitting', async () => {
    const user = userEvent.setup();
    renderWithQuery(<LoginForm />);

    await user.click(screen.getByRole('button', { name: 'Entrar' }));

    expect(screen.getByRole('alert')).toHaveTextContent('Preencha e-mail e senha.');
    expect(mockMutateAsync).not.toHaveBeenCalled();
  });

  it('submits credentials and redirects organizer to /organizer', async () => {
    const user = userEvent.setup();
    mockMutateAsync.mockResolvedValueOnce({
      login: {
        user: {
          id: '1',
          name: 'João',
          email: 'joao@example.com',
          cpfMasked: '***.456.789-**',
          role: UserRole.Organizer,
          createdAt: '2026-01-01T00:00:00.000Z',
        },
        accessToken: 'at',
        refreshToken: 'rt',
      },
    });

    renderWithQuery(<LoginForm />);
    await user.type(screen.getByLabelText(/E-mail/i), 'joao@example.com');
    await user.type(screen.getByLabelText(/Senha/i), 'senha-forte-123');
    await user.click(screen.getByRole('button', { name: 'Entrar' }));

    expect(mockMutateAsync).toHaveBeenCalledWith({
      email: 'joao@example.com',
      password: 'senha-forte-123',
    });
    expect(mockPush).toHaveBeenCalledWith('/organizer');
  });
});
