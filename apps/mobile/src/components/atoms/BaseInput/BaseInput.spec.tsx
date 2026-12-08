import { fireEvent, render } from '@testing-library/react-native';
import { BaseInput } from './BaseInput';

describe('BaseInput (mobile)', () => {
  it('renders label and forwards text changes', () => {
    const onChangeText = jest.fn();
    const { getByLabelText, getByText } = render(
      <BaseInput label="E-mail" value="" onChangeText={onChangeText} />,
    );

    expect(getByText('E-mail')).toBeTruthy();
    fireEvent.changeText(getByLabelText('E-mail'), 'ana@example.com');
    expect(onChangeText).toHaveBeenCalledWith('ana@example.com');
  });

  it('displays error text when error is provided', () => {
    const { getByText } = render(
      <BaseInput label="CPF" value="" error="CPF inválido" onChangeText={() => undefined} />,
    );

    expect(getByText('CPF inválido')).toBeTruthy();
  });
});
