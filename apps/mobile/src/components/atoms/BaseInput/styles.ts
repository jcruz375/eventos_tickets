import { tokens } from '@eventos/design-tokens';
import { StyleSheet } from 'react-native';

export const styles = StyleSheet.create({
  container: {
    gap: 6,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: tokens.colors.textPrimary,
  },
  input: {
    borderWidth: 1,
    borderColor: tokens.colors.borderDefault,
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
    color: tokens.colors.textPrimary,
    backgroundColor: tokens.colors.surfaceCard,
  },
  inputError: {
    borderColor: tokens.colors.feedbackDanger,
  },
  inputDisabled: {
    backgroundColor: tokens.colors.surfaceMuted,
    opacity: 0.7,
  },
  errorText: {
    fontSize: 12,
    color: tokens.colors.feedbackDanger,
  },
});
