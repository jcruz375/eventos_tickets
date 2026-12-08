import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { BaseInput } from './BaseInput';

describe('BaseInput', () => {
  it('emits the typed value through onChange', async () => {
    const user = userEvent.setup();
    const handleChange = vi.fn();

    render(<BaseInput id="email" name="email" value="" onChange={handleChange} />);
    await user.type(screen.getByRole('textbox'), 'a');

    expect(handleChange).toHaveBeenCalledWith('a');
  });

  it('exposes error and description state to assistive tech', () => {
    render(
      <BaseInput
        id="email"
        name="email"
        value=""
        hasError
        ariaDescribedBy="email-error"
        onChange={() => undefined}
      />,
    );

    const input = screen.getByRole('textbox');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toHaveAttribute('aria-describedby', 'email-error');
  });

  it('respects disabled and required flags and password type', () => {
    render(
      <BaseInput
        id="pwd"
        name="pwd"
        type="password"
        value=""
        isDisabled
        isRequired
        onChange={() => undefined}
      />,
    );

    const input = document.getElementById('pwd');
    expect(input).toBeDisabled();
    expect(input).toBeRequired();
    expect(input).toHaveAttribute('type', 'password');
  });

  it('calls onBlur', async () => {
    const user = userEvent.setup();
    const handleBlur = vi.fn();

    render(<BaseInput id="a" name="a" value="" onChange={() => undefined} onBlur={handleBlur} />);
    await user.click(screen.getByRole('textbox'));
    await user.tab();

    expect(handleBlur).toHaveBeenCalledTimes(1);
  });
});
