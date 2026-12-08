import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { BaseSelect } from './BaseSelect';

describe('BaseSelect', () => {
  it('renders selected option label', () => {
    render(
      <BaseSelect
        value="SEATED"
        ariaLabel="Tipo de setor"
        options={[
          { value: 'GENERAL_ADMISSION', label: 'Pista' },
          { value: 'SEATED', label: 'Cadeira Numerada' },
        ]}
        onValueChange={() => undefined}
      />,
    );
    expect(screen.getByRole('combobox', { name: 'Tipo de setor' })).toHaveTextContent(
      'Cadeira Numerada',
    );
  });
});
