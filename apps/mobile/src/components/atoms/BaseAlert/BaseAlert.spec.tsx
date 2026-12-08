import { render } from '@testing-library/react-native';
import { BaseAlert } from './BaseAlert';

describe('BaseAlert (mobile)', () => {
  it('renders title and message', () => {
    const { getByText } = render(
      <BaseAlert title="Erro" message="Credenciais inválidas" variant="danger" />,
    );

    expect(getByText('Erro')).toBeTruthy();
    expect(getByText('Credenciais inválidas')).toBeTruthy();
  });
});
