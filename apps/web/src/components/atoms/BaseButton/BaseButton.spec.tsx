import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { BaseButton } from './BaseButton';

describe('BaseButton', () => {
  it('renders label and triggers onClick when enabled', async () => {
    const user = userEvent.setup();
    const handleClick = vi.fn();

    render(<BaseButton label="Comprar" onClick={handleClick} />);

    const button = screen.getByRole('button', { name: 'Comprar' });
    await user.click(button);

    expect(handleClick).toHaveBeenCalledTimes(1);
  });

  it('disables interaction and shows loading label when isLoading is true', async () => {
    const user = userEvent.setup();
    const handleClick = vi.fn();

    render(<BaseButton label="Comprar" isLoading onClick={handleClick} />);

    const button = screen.getByRole('button', { name: 'Carregando...' });
    expect(button).toBeDisabled();
    expect(button).toHaveAttribute('aria-busy', 'true');

    await user.click(button);
    expect(handleClick).not.toHaveBeenCalled();
  });

  it('disables button when isDisabled is true', () => {
    render(<BaseButton label="Indisponível" isDisabled />);

    expect(screen.getByRole('button', { name: 'Indisponível' })).toBeDisabled();
  });
});
