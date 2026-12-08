import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { BaseInput } from '@/components/atoms/BaseInput';
import { FormField } from './FormField';
import { getFieldDescribedBy } from './utils';

describe('FormField', () => {
  it('associates the label with the control', () => {
    render(
      <FormField id="email" label="E-mail">
        <BaseInput id="email" name="email" value="" onChange={() => undefined} />
      </FormField>,
    );

    expect(screen.getByLabelText('E-mail')).toBeInTheDocument();
  });

  it('renders hint and error with stable ids', () => {
    render(
      <FormField id="cpf" label="CPF" hint="Somente números" error="CPF inválido" isRequired>
        <BaseInput id="cpf" name="cpf" value="" onChange={() => undefined} />
      </FormField>,
    );

    expect(screen.getByText('Somente números')).toHaveAttribute('id', 'cpf-hint');
    expect(screen.getByRole('alert')).toHaveAttribute('id', 'cpf-error');
    expect(screen.getByRole('alert')).toHaveTextContent('CPF inválido');
  });

  it('builds aria-describedby from hint and error', () => {
    expect(getFieldDescribedBy('x', true, true)).toBe('x-hint x-error');
    expect(getFieldDescribedBy('x', false, true)).toBe('x-error');
    expect(getFieldDescribedBy('x', false, false)).toBeUndefined();
  });
});
