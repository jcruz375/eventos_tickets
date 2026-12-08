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
    render(<BaseButton label="IndisponÃ­vel" isDisabled />);

    expect(screen.getByRole('button', { name: 'IndisponÃ­vel' })).toBeDisabled();
  });

  it('defaults to type button and supports submit type', () => {
    const { rerender } = render(<BaseButton label="Padrão" />);
    expect(screen.getByRole('button', { name: 'Padrão' })).toHaveAttribute('type', 'button');

    rerender(<BaseButton label="Enviar" type="submit" />);
    expect(screen.getByRole('button', { name: 'Enviar' })).toHaveAttribute('type', 'submit');
  });

  it('applies the full-width modifier', () => {
    render(<BaseButton label="Largo" isFullWidth />);

    expect(screen.getByRole('button', { name: 'Largo' }).className).toContain(
      'base-button--full-width',
    );
  });
});
