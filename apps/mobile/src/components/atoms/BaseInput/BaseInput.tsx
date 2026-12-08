import type { ReactElement } from 'react';
import { Text, TextInput, View } from 'react-native';
import type { IBaseInputProps } from './props';
import { styles } from './styles';

export function BaseInput({
  label,
  value,
  placeholder,
  error,
  isSecure = false,
  isDisabled = false,
  keyboardType = 'default',
  autoCapitalize = 'none',
  testID,
  onChangeText,
}: IBaseInputProps): ReactElement {
  const inputStyle = [
    styles.input,
    error ? styles.inputError : undefined,
    isDisabled ? styles.inputDisabled : undefined,
  ];
  const errorElement: ReactElement | null = error ? (
    <Text style={styles.errorText} accessibilityRole="alert">
      {error}
    </Text>
  ) : null;

  return (
    <View style={styles.container}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        testID={testID}
        accessibilityLabel={label}
        style={inputStyle}
        value={value}
        placeholder={placeholder}
        secureTextEntry={isSecure}
        editable={!isDisabled}
        keyboardType={keyboardType}
        autoCapitalize={autoCapitalize}
        onChangeText={onChangeText}
      />
      {errorElement}
    </View>
  );
}
