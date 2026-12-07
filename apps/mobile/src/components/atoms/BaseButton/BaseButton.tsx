import type { ReactElement } from 'react';
import { Pressable, Text } from 'react-native';
import type { IBaseButtonProps } from './props';
import { styles } from './styles';

export function BaseButton({
  label,
  variant = 'primary',
  isDisabled = false,
  onPress,
}: IBaseButtonProps): ReactElement {
  const containerStyle = [
    styles.button,
    variant === 'primary' ? styles.primary : styles.secondary,
    isDisabled ? styles.disabled : undefined,
  ];
  const labelStyle = [
    styles.label,
    variant === 'primary' ? styles.primaryLabel : styles.secondaryLabel,
  ];

  const handlePress = (): void => {
    if (isDisabled) {
      return;
    }
    onPress?.();
  };

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: isDisabled }}
      disabled={isDisabled}
      style={containerStyle}
      onPress={handlePress}
    >
      <Text style={labelStyle}>{label}</Text>
    </Pressable>
  );
}
