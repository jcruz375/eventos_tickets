import { tokens } from '@eventos/design-tokens';
import { StyleSheet } from 'react-native';

export const styles = StyleSheet.create({
  container: {
    gap: 10,
  },
  empty: {
    fontSize: 14,
    color: tokens.colors.textSecondary,
  },
  card: {
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: tokens.colors.feedbackDanger,
    backgroundColor: tokens.colors.surfaceCard,
    gap: 4,
  },
  title: {
    fontSize: 14,
    fontWeight: '700',
    color: tokens.colors.feedbackDanger,
  },
  meta: {
    fontSize: 13,
    color: tokens.colors.textPrimary,
  },
});
