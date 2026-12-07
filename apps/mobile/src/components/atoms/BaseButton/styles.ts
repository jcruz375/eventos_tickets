import { tokens } from '@eventos/design-tokens';
import { StyleSheet } from 'react-native';

export const styles = StyleSheet.create({
  button: {
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primary: {
    backgroundColor: tokens.colors.brandPrimary,
  },
  secondary: {
    backgroundColor: tokens.colors.surfaceMuted,
  },
  disabled: {
    opacity: 0.5,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
  },
  primaryLabel: {
    color: tokens.colors.textInverse,
  },
  secondaryLabel: {
    color: tokens.colors.textPrimary,
  },
});
