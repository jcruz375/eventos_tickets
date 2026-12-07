import { fireEvent, render, screen } from '@testing-library/react-native';
import { BaseButton } from './BaseButton';

describe('BaseButton (Mobile)', () => {
  it('renders label and triggers onPress when enabled', () => {
    const handlePress = jest.fn();

    render(<BaseButton label="Abrir Carteira" onPress={handlePress} />);

    fireEvent.press(screen.getByText('Abrir Carteira'));
    expect(handlePress).toHaveBeenCalledTimes(1);
  });

  it('does not trigger onPress when disabled', () => {
    const handlePress = jest.fn();

    render(<BaseButton label="Bloqueado" isDisabled onPress={handlePress} />);

    fireEvent.press(screen.getByText('Bloqueado'));
    expect(handlePress).not.toHaveBeenCalled();
  });
});
