import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { BaseTabs } from './BaseTabs';

describe('BaseTabs', () => {
  it('renders active tab content', () => {
    render(
      <BaseTabs
        value="map"
        onValueChange={() => undefined}
        items={[
          { value: 'map', label: 'Mapa', content: <p>Conteúdo do Mapa</p> },
          { value: 'batches', label: 'Lotes', content: <p>Conteúdo dos Lotes</p> },
        ]}
      />,
    );
    expect(screen.getByText('Conteúdo do Mapa')).toBeInTheDocument();
  });
});
