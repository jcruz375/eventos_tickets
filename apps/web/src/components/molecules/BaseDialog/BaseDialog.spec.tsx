import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { BaseDialog } from './BaseDialog';

describe('BaseDialog', () => {
  it('renders title and children when open', () => {
    render(
      <BaseDialog isOpen title="Novo Lote" onOpenChange={() => undefined}>
        <p>Formulário do lote</p>
      </BaseDialog>,
    );
    expect(screen.getByText('Novo Lote')).toBeInTheDocument();
    expect(screen.getByText('Formulário do lote')).toBeInTheDocument();
  });
});
