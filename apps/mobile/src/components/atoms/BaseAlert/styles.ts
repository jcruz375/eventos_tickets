import { tokens } from '@eventos/design-tokens';
import { StyleSheet } from 'react-native';

export const styles = StyleSheet.create({
  container: {
    padding: 12,
    borderRadius: 8,
    borderLeftWidth: 4,
    backgroundColor: tokens.colors.surfaceMuted,
    gap: 4,
  },
  info: {
    borderLeftColor: tokens.colors.feedbackInfo,
  },
  success: {
    borderLeftColor: tokens.colors.feedbackSuccess,
  },
  danger: {
    borderLeftColor: tokens.colors.feedbackDanger,
  },
  title: {
    fontSize: 14,
    fontWeight: '700',
    color: tokens.colors.textPrimary,
  },
  message: {
    fontSize: 14,
    color: tokens.colors.textPrimary,
  },
});
