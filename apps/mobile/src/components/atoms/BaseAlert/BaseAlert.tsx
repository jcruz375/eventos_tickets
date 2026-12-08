import type { ReactElement } from 'react';
import { Text, View } from 'react-native';
import type { IBaseAlertProps } from './props';
import { styles } from './styles';

export function BaseAlert({ message, title, variant = 'info' }: IBaseAlertProps): ReactElement {
  const containerStyle = [styles.container, styles[variant]];
  const titleElement: ReactElement | null = title ? (
    <Text style={styles.title}>{title}</Text>
  ) : null;

  return (
    <View style={containerStyle} accessibilityRole="alert">
      {titleElement}
      <Text style={styles.message}>{message}</Text>
    </View>
  );
}
